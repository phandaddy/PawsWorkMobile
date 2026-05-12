using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ServerPawWork.Data;
using ServerPawWork.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _config;

    public AuthController(AppDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    // ==========================================
    // POST /api/auth/login
    // ==========================================
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == request.Email);

        if (user == null || user.PasswordHash != request.Password)
            return Unauthorized(new { message = "Email hoặc mật khẩu không đúng" });

        if (!user.IsActive)
            return Unauthorized(new { message = "Tài khoản đã bị khóa" });

        var token = GenerateToken(user);

        return Ok(new
        {
            token,
            userId = user.UserId,
            fullName = user.FullName,
            email = user.Email,
            role = user.Role
        });
    }

    // ==========================================
    // POST /api/auth/register
    // ==========================================
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        // Validate cơ bản
        if (string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Password) ||
            string.IsNullOrWhiteSpace(request.FullName))
            return BadRequest(new { message = "Vui lòng điền đầy đủ thông tin." });

        // Kiểm tra email đã tồn tại chưa
        var exists = await _context.Users.AnyAsync(u => u.Email == request.Email);
        if (exists)
            return BadRequest(new { message = "Email đã được sử dụng." });

        var user = new User
        {
            Email = request.Email.Trim().ToLower(),
            PasswordHash = request.Password,   // TODO: hash bcrypt sau
            FullName = request.FullName.Trim(),
            PhoneNumber = request.PhoneNumber?.Trim() ?? string.Empty,
            Address = request.Address?.Trim() ?? string.Empty,
            Role = "owner",
            AvatarUrl = string.Empty,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var token = GenerateToken(user);

        return Ok(new
        {
            token,
            userId = user.UserId,
            fullName = user.FullName,
            email = user.Email,
            role = user.Role,
            message = "Đăng ký thành công."
        });
    }

    // ==========================================
    // Helper: tạo JWT token
    // ==========================================
    private string GenerateToken(User user)
    {
        var claims = new[]
        {
            new Claim("userId",        user.UserId.ToString()),
            new Claim("email",         user.Email),
            new Claim("role",          user.Role),
            new Claim(ClaimTypes.Name, user.FullName)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddDays(double.Parse(_config["Jwt:ExpireDays"]!)),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

// ─── Models ───────────────────────────────────────────
public class LoginRequest
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class RegisterRequest
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public string Password { get; set; } = string.Empty;
}