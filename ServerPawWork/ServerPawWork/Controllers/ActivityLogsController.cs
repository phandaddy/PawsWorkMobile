using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;

namespace ServerPawWork.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class ActivityLogsController : ControllerBase
    {
        private readonly AppDbContext _context;
        public ActivityLogsController(AppDbContext context) { _context = context; }

        // GET: api/ActivityLogs — lấy log hôm nay của user
        [HttpGet]
        public async Task<IActionResult> GetActivityLogs()
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);
            var today = DateOnly.FromDateTime(DateTime.Today);

            var logs = await _context.ActivityLogs
                .Where(a => a.Pet.OwnerId == userId
                         && DateOnly.FromDateTime(a.LoggedAt) == today)
                .Include(a => a.Pet)
                .OrderBy(a => a.LogTime)
                .Select(a => new
                {
                    logId = a.LogId,
                    petId = a.PetId,
                    petName = a.Pet.Name,
                    activityType = a.ActivityType,
                    title = a.Title,
                    description = a.Description,
                    logTime = a.LogTime,
                    hasReview = a.HasReview,
                })
                .ToListAsync();

            // Đếm tổng số log (dùng cho stat Ảnh)
            var totalLogs = await _context.ActivityLogs
                .CountAsync(a => a.Pet.OwnerId == userId);

            // Lấy StartTime + EndTime về client trước, rồi mới tính TotalHours
            // vì EF Core không thể dịch TimeSpan.TotalHours sang SQL
            var shifts = await _context.Bookings
                .Where(b => b.Pet.OwnerId == userId
                         && b.WorkDate == today
                         && b.Status == "confirmed")
                .Include(b => b.Shift)
                .Where(b => b.Shift != null)
                .Select(b => new
                {
                    StartTime = b.Shift!.StartTime,
                    EndTime = b.Shift!.EndTime
                })
                .ToListAsync(); // ← fetch về client

            var hoursToday = shifts
                .Sum(s => (s.EndTime - s.StartTime).TotalHours); // ← tính ở client

            return Ok(new
            {
                stats = new
                {
                    hoursToday = Math.Round(hoursToday, 1),
                    totalLogs,
                },
                logs
            });
        }
    }
}