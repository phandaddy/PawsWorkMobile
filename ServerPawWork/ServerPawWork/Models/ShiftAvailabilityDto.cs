// ShiftAvailabilityDto.cs
namespace ServerPawWork.Models;

public class ShiftAvailabilityDto
{
    public int ShiftId { get; set; }
    public string ShiftName { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public long BasePayVnd { get; set; }
    public int MaxSlots { get; set; }
    public int UsedSlots { get; set; }
    public bool IsFull => UsedSlots >= MaxSlots;
}
