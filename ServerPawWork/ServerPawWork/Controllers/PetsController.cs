using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;
using ServerPawWork.Models;

namespace ServerPawWork.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PetsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PetsController(AppDbContext context)
        {
            _context = context;
        }

        // ── helper ──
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
        // GET: api/Pets
        // ==========================================
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetPets()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var pets = await _context.Pets
                .Where(p => p.OwnerId == userId)
                .ToListAsync();

            var petIds = pets.Select(p => p.PetId).ToList();

            var ratings = await _context.VwPetAvgRatings
                .Where(r => petIds.Contains(r.PetId))
                .ToListAsync();

            var shiftCounts = await _context.Bookings
                .Where(b => petIds.Contains(b.PetId))
                .GroupBy(b => b.PetId)
                .Select(g => new { PetId = g.Key, Count = g.Count() })
                .ToListAsync();

            var result = pets.Select(p => new
            {
                petId = p.PetId,
                name = p.Name,
                breed = p.Breed,
                species = p.Species,
                gender = p.Gender,
                ageMonths = p.AgeMonths,
                status = p.Status,
                health = p.Health,
                photoUrl = p.PhotoUrl,
                vaccinated = p.Vaccinated,
                rating = ratings.FirstOrDefault(r => r.PetId == p.PetId)?.AvgRating ?? 0,
                totalShifts = shiftCounts.FirstOrDefault(s => s.PetId == p.PetId)?.Count ?? 0,
            });

            return Ok(result);
        }

        // ==========================================
        // POST: api/Pets
        // ==========================================
        [Authorize]
        [HttpPost]
        public async Task<IActionResult> PostPet([FromBody] CreatePetDto dto)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var pet = new Pet
            {
                OwnerId = userId.Value,
                Name = dto.Name.Trim(),
                Species = dto.Species,
                Breed = dto.Breed.Trim(),
                Gender = dto.Gender,
                AgeMonths = dto.AgeMonths,
                WeightKg = dto.WeightKg,
                Color = dto.Color?.Trim(),
                Notes = dto.Notes?.Trim(),
                Vaccinated = dto.Vaccinated,
                Health = dto.Health ?? "good",
                Status = "pending",
                PhotoUrl = dto.PhotoUrl,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };

            _context.Pets.Add(pet);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Thêm thú cưng thành công.", petId = pet.PetId });
        }

        // ==========================================
        // PUT: api/Pets/5
        // ==========================================
        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> PutPet(int id, [FromBody] CreatePetDto dto)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var pet = await _context.Pets
                .FirstOrDefaultAsync(p => p.PetId == id && p.OwnerId == userId);

            if (pet == null)
                return NotFound(new { message = "Không tìm thấy thú cưng." });

            pet.Name = dto.Name.Trim();
            pet.Species = dto.Species;
            pet.Breed = dto.Breed.Trim();
            pet.Gender = dto.Gender;
            pet.AgeMonths = dto.AgeMonths;
            pet.WeightKg = dto.WeightKg;
            pet.Color = dto.Color?.Trim();
            pet.Notes = dto.Notes?.Trim();
            pet.Vaccinated = dto.Vaccinated;
            pet.Health = dto.Health ?? pet.Health;
            pet.PhotoUrl = dto.PhotoUrl ?? pet.PhotoUrl;
            pet.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thú cưng thành công." });
        }

        // ==========================================
        // DELETE: api/Pets/5
        // ==========================================
        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePet(int id)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var pet = await _context.Pets
                .FirstOrDefaultAsync(p => p.PetId == id && p.OwnerId == userId);

            if (pet == null)
                return NotFound(new { message = "Không tìm thấy thú cưng." });

            _context.Pets.Remove(pet);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Xóa thú cưng thành công." });
        }

        private bool PetExists(int id) =>
            _context.Pets.Any(e => e.PetId == id);
    }
}