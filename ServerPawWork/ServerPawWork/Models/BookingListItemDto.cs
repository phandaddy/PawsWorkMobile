namespace ServerPawWork.Models;

public class BookingListItemDto
{
    public int BookingId { get; set; }

    public string PetName { get; set; } = string.Empty;
    public string ShiftName { get; set; } = string.Empty;   // "Morning" | "Afternoon" | "Evening"
    public string StartTime { get; set; } = string.Empty;   // "08:00:00"
    public string EndTime { get; set; } = string.Empty;     // "12:00:00"
    public string WorkDate { get; set; } = string.Empty;   // "2025-05-15T00:00:00"
    public string Status { get; set; } = string.Empty;   // "confirmed" | "pending" | ...
    public long CostVnd { get; set; }
    public bool CanCancel { get; set; }
}