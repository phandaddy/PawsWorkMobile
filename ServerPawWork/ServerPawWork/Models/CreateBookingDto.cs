// CreateBookingDto.cs
namespace ServerPawWork.Models;

public class CreateBookingDto
{
    public int PetId { get; set; }
    public int ShiftId { get; set; }
    public string WorkDate { get; set; } = string.Empty;
    public bool IncludeFood { get; set; }
}