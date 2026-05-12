using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;
using ServerPawWork.Models;
using System.Security.Claims;

namespace ServerPawWork.Controllers;

[ApiController]
[Route("api/calendar")]
public class CalendarController : ControllerBase
{
    private readonly AppDbContext _db;

    public CalendarController(AppDbContext db)
    {
        _db = db;
    }

    private int? GetUserId()
    {
        var claim = User.FindFirst("userId")?.Value
                 ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                 ?? User.FindFirst("sub")?.Value;

        if (claim == null) return null;
        if (int.TryParse(claim, out var id)) return id;
        return null;
    }

    // ==========================================
    // GET api/calendar/bookings
    // ==========================================
    [HttpGet("bookings")]
    [Authorize]
    public async Task<IActionResult> GetMyBookings()
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized();

        var raw = await _db.Bookings
            .Where(b => b.Pet.OwnerId == userId)
            .Join(_db.Pets,
                b => b.PetId,
                p => p.PetId,
                (b, p) => new { b, p })
            .Join(_db.Shifts,
                bp => bp.b.ShiftId,
                s => s.ShiftId,
                (bp, s) => new
                {
                    bp.b.BookingId,
                    PetName = bp.p.Name,
                    ShiftName = s.ShiftName,
                    StartTime = s.StartTime,
                    EndTime = s.EndTime,
                    WorkDate = bp.b.WorkDate,   // ← giữ nguyên DateOnly, chưa ToString
                    bp.b.Status,
                    bp.b.CostVnd,
                    bp.b.CanCancel,
                })
            .OrderByDescending(x => x.WorkDate)
            .ToListAsync();

        // ← map sang DTO ở client, ToString() chạy ở C# không phải SQL
        var result = raw.Select(x => new BookingListItemDto
        {
            BookingId = x.BookingId,
            PetName = x.PetName,
            ShiftName = x.ShiftName,
            StartTime = x.StartTime.ToString(@"hh\:mm\:ss"),
            EndTime = x.EndTime.ToString(@"hh\:mm\:ss"),
            WorkDate = x.WorkDate.ToString("yyyy-MM-dd") + "T00:00:00",
            Status = x.Status,
            CostVnd = x.CostVnd,
            CanCancel = x.CanCancel,
        }).ToList();

        return Ok(result);
    }

    // ==========================================
    // DELETE api/calendar/bookings/{id}
    // ==========================================
    [HttpDelete("bookings/{id}")]
    [Authorize]
    public async Task<IActionResult> CancelBooking(int id)
    {
        var userId = GetUserId();
        if (userId == null) return Unauthorized();

        var booking = await _db.Bookings
            .Include(b => b.Pet)
            .FirstOrDefaultAsync(b => b.BookingId == id && b.Pet.OwnerId == userId);

        if (booking == null)
            return NotFound(new { message = "Không tìm thấy lịch." });

        if (!booking.CanCancel)
            return BadRequest(new { message = "Lịch này không thể hủy." });

        if (booking.Status == "cancelled")
            return BadRequest(new { message = "Lịch đã được hủy trước đó." });

        booking.Status = "cancelled";
        booking.CanCancel = false;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Hủy lịch thành công." });
    }
}