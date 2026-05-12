// Controllers/DashboardController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;

namespace ServerPawWork.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly AppDbContext _context;
        public DashboardController(AppDbContext context) { _context = context; }

        [HttpGet]
        public async Task<IActionResult> GetDashboard()
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);
            var today = DateTime.Today;

            // ✅ Chạy tuần tự — không dùng Task.WhenAll nữa
            var dash = await _context.VwDashboards
                            .Where(d => d.UserId == userId)
                            .FirstOrDefaultAsync();

            var pets = await _context.Pets
                            .Where(p => p.OwnerId == userId)
                            .ToListAsync();

            var bookings = await _context.Bookings
                            .Where(b => b.Pet.OwnerId == userId
                                     && b.WorkDate == DateOnly.FromDateTime(today))
                            .Include(b => b.Shift)
                            .Include(b => b.Pet)
                            .ToListAsync();

            var notifs = await _context.Notifications
                            .Where(n => n.UserId == userId)
                            .OrderByDescending(n => n.CreatedAt)
                            .Take(10)
                            .ToListAsync();

            if (dash == null) return NotFound();

            var result = new
            {
                userId = dash.UserId,
                fullName = dash.FullName,
                email = dash.Email,
                avatarUrl = dash.AvatarUrl,
                role = dash.Role,

                stats = new
                {
                    totalPets = dash.TotalPets ?? 0,
                    todayBookings = dash.TodayBookings ?? 0,
                    walletBalance = dash.BalanceVnd,
                    averageRating = Math.Round(dash.AverageRating, 1),
                    unreadNotifs = dash.UnreadNotifs ?? 0,
                },

                pets = pets.Select(p => new
                {
                    petId = p.PetId,
                    name = p.Name,
                    breed = p.Breed,
                    species = p.Species,
                    status = p.Status,
                    health = p.Health,
                    photoUrl = p.PhotoUrl,
                    vaccinated = p.Vaccinated,
                }),

                todaySchedules = bookings.Select(b => new
                {
                    bookingId = b.BookingId,
                    petName = b.Pet.Name,
                    petPhoto = b.Pet.PhotoUrl,
                    shiftName = b.Shift?.ShiftName,
                    startTime = b.Shift?.StartTime,
                    endTime = b.Shift?.EndTime,
                    status = b.Status,
                    bookingDate = b.WorkDate,
                }),

                notifications = notifs.Select(n => new
                {
                    notificationId = n.NotifId,
                    icon = n.Icon,
                    title = n.Title,
                    isRead = n.IsRead,
                    createdAt = n.CreatedAt,
                }),

                wallet = new
                {
                    balanceVND = dash.BalanceVnd,
                    thisMonthIncome = dash.ThisMonthIncome,
                    thisMonthExpense = dash.ThisMonthExpense,
                    lastMonthIncome = dash.LastMonthIncome,
                    lastMonthExpense = dash.LastMonthExpense,
                }
            };

            return Ok(result);
        }
    }
}