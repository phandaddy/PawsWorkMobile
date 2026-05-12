using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ServerPawWork.Data;

namespace ServerPawWork.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class TransactionsController : ControllerBase
    {
        private readonly AppDbContext _context;
        public TransactionsController(AppDbContext context) { _context = context; }

        // GET: api/Transactions — lịch sử giao dịch của user
        [HttpGet]
        public async Task<IActionResult> GetTransactions()
        {
            var userId = int.Parse(User.FindFirst("userId")!.Value);

            var wallet = await _context.Wallets
                .Where(w => w.OwnerId == userId)
                .FirstOrDefaultAsync();

            if (wallet == null) return NotFound();

            var transactions = await _context.Transactions
                .Where(t => t.WalletId == wallet.WalletId)
                .OrderByDescending(t => t.TransactedAt)
                .Select(t => new
                {
                    transactionId = t.TransactionId,
                    type = t.Type,
                    description = t.Description,
                    amountVnd = t.AmountVnd,
                    status = t.Status,
                    transactedAt = t.TransactedAt,
                })
                .ToListAsync();

            return Ok(transactions);
        }
    }
}