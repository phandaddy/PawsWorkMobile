using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;
using ServerPawWork.Models;

namespace ServerPawWork.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class WalletsController : ControllerBase
    {
        private readonly AppDbContext _context;
        public WalletsController(AppDbContext context) { _context = context; }

        // GET: api/Wallets — lấy ví của user đang đăng nhập
        [HttpGet]
        public async Task<IActionResult> GetWallet()
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var wallet = await _context.Wallets
                .Where(w => w.OwnerId == userId)
                .FirstOrDefaultAsync();

            if (wallet == null) return NotFound();
            return Ok(wallet);
        }

        // POST: api/Wallets/deposit — nạp tiền
        [HttpPost("deposit")]
        public async Task<IActionResult> Deposit([FromBody] TransactionRequest req)
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var wallet = await _context.Wallets
                .Where(w => w.OwnerId == userId)
                .FirstOrDefaultAsync();

            if (wallet == null) return NotFound();
            if (req.Amount <= 0) return BadRequest(new { message = "Số tiền không hợp lệ" });

            // Cập nhật số dư
            wallet.BalanceVnd += req.Amount;
            wallet.ThisMonthIncome += req.Amount;
            wallet.UpdatedAt = DateTime.Now;

            // Tạo transaction
            _context.Transactions.Add(new Transaction
            {
                WalletId = wallet.WalletId,
                Type = "deposit",
                Description = req.Description ?? "Nạp tiền vào ví",
                AmountVnd = req.Amount,
                Status = "completed",
                TransactedAt = DateTime.Now,
            });

            await _context.SaveChangesAsync();
            return Ok(new { message = "Nạp tiền thành công", balance = wallet.BalanceVnd });
        }

        // POST: api/Wallets/withdraw — rút tiền
        [HttpPost("withdraw")]
        public async Task<IActionResult> Withdraw([FromBody] TransactionRequest req)
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var wallet = await _context.Wallets
                .Where(w => w.OwnerId == userId)
                .FirstOrDefaultAsync();

            if (wallet == null) return NotFound();
            if (req.Amount <= 0) return BadRequest(new { message = "Số tiền không hợp lệ" });
            if (req.Amount > wallet.BalanceVnd) return BadRequest(new { message = "Số dư không đủ" });

            // Cập nhật số dư
            wallet.BalanceVnd -= req.Amount;
            wallet.ThisMonthExpense += req.Amount;
            wallet.UpdatedAt = DateTime.Now;

            // Tạo transaction
            _context.Transactions.Add(new Transaction
            {
                WalletId = wallet.WalletId,
                Type = "withdrawal",
                Description = req.Description ?? "Rút tiền từ ví",
                AmountVnd = req.Amount,
                Status = "completed",
                TransactedAt = DateTime.Now,
            });

            await _context.SaveChangesAsync();
            return Ok(new { message = "Rút tiền thành công", balance = wallet.BalanceVnd });
        }
    }

    // Model nhận request
    public class TransactionRequest
    {
        public long Amount { get; set; }
        public string? Description { get; set; }
    }
}