using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;
using ServerPawWork.Models;

namespace ServerPawWork.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class BookingsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public BookingsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Bookings
        [HttpGet]
        public async Task<IActionResult> GetBookings()
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var bookings = await _context.Bookings
                .Include(b => b.Pet)
                .Include(b => b.Shift)
                .Where(b => b.Pet.OwnerId == userId)
                .OrderByDescending(b => b.WorkDate)
                .Select(b => new
                {
                    bookingId = b.BookingId,
                    petId = b.PetId,
                    petName = b.Pet.Name,
                    shiftId = b.ShiftId,
                    shiftName = b.Shift.ShiftName,
                    workDate = b.WorkDate.ToString("yyyy-MM-dd"),
                    includeFood = b.IncludeFood,
                    status = b.Status,
                    costVnd = b.CostVnd,
                    canCancel = b.CanCancel,
                })
                .ToListAsync();

            return Ok(bookings);
        }

        // GET: api/Bookings/dates?month=2025-05
        [HttpGet("dates")]
        public async Task<IActionResult> GetBookedDates([FromQuery] string month)
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            if (string.IsNullOrEmpty(month) ||
                !DateOnly.TryParse(month + "-01", out var parsedMonth))
                return BadRequest(new { message = "Tham số month không hợp lệ. Dùng định dạng YYYY-MM." });

            var firstDay = parsedMonth;
            var lastDay = firstDay.AddMonths(1).AddDays(-1);

            var dates = await _context.Bookings
                .Include(b => b.Pet)
                .Where(b => b.Pet.OwnerId == userId
                         && b.WorkDate >= firstDay
                         && b.WorkDate <= lastDay)
                .Select(b => new { workDate = b.WorkDate.ToString("yyyy-MM-dd") })
                .Distinct()
                .ToListAsync();

            return Ok(dates);
        }

        // GET: api/Bookings/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetBooking(int id)
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var booking = await _context.Bookings
                .Include(b => b.Pet)
                .Include(b => b.Shift)
                .FirstOrDefaultAsync(b => b.BookingId == id && b.Pet.OwnerId == userId);

            if (booking == null) return NotFound();

            return Ok(new
            {
                bookingId = booking.BookingId,
                petId = booking.PetId,
                petName = booking.Pet.Name,
                shiftId = booking.ShiftId,
                shiftName = booking.Shift.ShiftName,
                workDate = booking.WorkDate.ToString("yyyy-MM-dd"),
                includeFood = booking.IncludeFood,
                status = booking.Status,
                costVnd = booking.CostVnd,
                canCancel = booking.CanCancel,
            });
        }

        // POST: api/Bookings
        // Body: { petId, shiftId, workDate, includeFood }
        [HttpPost]
        public async Task<IActionResult> PostBooking([FromBody] CreateBookingDto dto)
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            // 1. Validate ngày
            if (!DateOnly.TryParse(dto.WorkDate, out var workDate))
                return BadRequest(new { message = "Ngày không hợp lệ." });

            var today = DateOnly.FromDateTime(DateTime.Today);
            var maxDate = today.AddDays(20);

            if (workDate < today)
                return BadRequest(new { message = "Không thể đặt lịch trong quá khứ." });

            if (workDate > maxDate)
                return BadRequest(new { message = "Chỉ được đặt lịch trong vòng 20 ngày tới." });

            // 2. Kiểm tra pet thuộc user
            var pet = await _context.Pets
                .FirstOrDefaultAsync(p => p.PetId == dto.PetId && p.OwnerId == userId);

            if (pet == null)
                return BadRequest(new { message = "Không tìm thấy thú cưng." });

            // 3. Kiểm tra shift tồn tại
            var shift = await _context.Shifts.FindAsync((byte)dto.ShiftId);
            if (shift == null)
                return BadRequest(new { message = "Ca làm không tồn tại." });

            // 4. Kiểm tra trùng lịch (cùng pet + ngày + ca)
            var duplicate = await _context.Bookings.AnyAsync(b =>
                b.PetId == dto.PetId &&
                b.ShiftId == dto.ShiftId &&
                b.WorkDate == workDate);

            if (duplicate)
                return Conflict(new { message = "Thú cưng này đã có lịch trong ca đó." });

            // 5. Kiểm tra & cập nhật slot
            var capacity = await _context.ShiftCapacities
                .FirstOrDefaultAsync(sc => sc.ShiftId == dto.ShiftId && sc.WorkDate == workDate);

            if (capacity == null)
            {
                capacity = new ShiftCapacity
                {
                    ShiftId = (byte)dto.ShiftId,
                    WorkDate = workDate,
                    MaxSlots = 5,
                    UsedSlots = 0,
                };
                _context.ShiftCapacities.Add(capacity);
            }

            if (capacity.UsedSlots >= capacity.MaxSlots)
                return Conflict(new { message = "Ca này đã đầy slot." });

            capacity.UsedSlots++;

            // 6. Tạo booking
            var booking = new Booking
            {
                PetId = dto.PetId,
                ShiftId = (byte)dto.ShiftId,
                WorkDate = workDate,
                IncludeFood = dto.IncludeFood,
                Status = "pending",
                CostVnd = shift.BasePayVnd,
                CanCancel = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };

            _context.Bookings.Add(booking);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetBooking), new { id = booking.BookingId }, new
            {
                bookingId = booking.BookingId,
                message = "Đặt lịch thành công.",
            });
        }

        // DELETE: api/Bookings/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBooking(int id)
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var booking = await _context.Bookings
                .Include(b => b.Pet)
                .FirstOrDefaultAsync(b => b.BookingId == id && b.Pet.OwnerId == userId);

            if (booking == null) return NotFound();

            if (!booking.CanCancel)
                return BadRequest(new { message = "Lịch này không thể hủy." });

            // Hoàn lại slot
            var capacity = await _context.ShiftCapacities
                .FirstOrDefaultAsync(sc => sc.ShiftId == booking.ShiftId
                                        && sc.WorkDate == booking.WorkDate);

            if (capacity != null && capacity.UsedSlots > 0)
                capacity.UsedSlots--;

            _context.Bookings.Remove(booking);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool BookingExists(int id) =>
            _context.Bookings.Any(e => e.BookingId == id);
    }

    public class CreateBookingDto
    {
        public int PetId { get; set; }
        public int ShiftId { get; set; }
        public string WorkDate { get; set; } = string.Empty;
        public bool IncludeFood { get; set; }
    }
}