using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;
using ServerPawWork.Models;

namespace ServerPawWork.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ShiftsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ShiftsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Shifts
        // GET: api/Shifts?date=2025-05-15
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Shift>>> GetShifts([FromQuery] string? date)
        {
            // Không có date → trả raw list như cũ
            if (string.IsNullOrEmpty(date))
                return await _context.Shifts.ToListAsync();

            if (!DateOnly.TryParse(date, out var workDate))
                return BadRequest(new { message = "Ngày không hợp lệ." });

            var shifts = await _context.Shifts.ToListAsync();

            var result = new List<ShiftAvailabilityDto>();
            foreach (var s in shifts)
            {
                var capacity = await _context.ShiftCapacities
                    .FirstOrDefaultAsync(sc => sc.ShiftId == s.ShiftId && sc.WorkDate == workDate);

                result.Add(new ShiftAvailabilityDto
                {
                    ShiftId = s.ShiftId,
                    ShiftName = s.ShiftName,
                    StartTime = s.StartTime.ToString(@"hh\:mm\:ss"),
                    EndTime = s.EndTime.ToString(@"hh\:mm\:ss"),
                    BasePayVnd = s.BasePayVnd,
                    MaxSlots = capacity?.MaxSlots ?? 5,
                    UsedSlots = capacity?.UsedSlots ?? 0,
                });
            }

            return Ok(result);
        }

        // GET: api/Shifts/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Shift>> GetShift(byte id)
        {
            var shift = await _context.Shifts.FindAsync(id);

            if (shift == null)
            {
                return NotFound();
            }

            return shift;
        }

        // PUT: api/Shifts/5
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPut("{id}")]
        public async Task<IActionResult> PutShift(byte id, Shift shift)
        {
            if (id != shift.ShiftId)
            {
                return BadRequest();
            }

            _context.Entry(shift).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!ShiftExists(id))
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }

            return NoContent();
        }

        // POST: api/Shifts
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPost]
        public async Task<ActionResult<Shift>> PostShift(Shift shift)
        {
            _context.Shifts.Add(shift);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                if (ShiftExists(shift.ShiftId))
                {
                    return Conflict();
                }
                else
                {
                    throw;
                }
            }

            return CreatedAtAction("GetShift", new { id = shift.ShiftId }, shift);
        }

        // DELETE: api/Shifts/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteShift(byte id)
        {
            var shift = await _context.Shifts.FindAsync(id);
            if (shift == null)
            {
                return NotFound();
            }

            _context.Shifts.Remove(shift);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool ShiftExists(byte id)
        {
            return _context.Shifts.Any(e => e.ShiftId == id);
        }
    }
}
