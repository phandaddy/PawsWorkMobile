namespace ServerPawWork.Models;

public class CreatePetDto
{
    public string  Name       { get; set; } = string.Empty;
    public string  Species    { get; set; } = string.Empty;  // "cat" | "dog" | ...
    public string  Breed      { get; set; } = string.Empty;
    public string  Gender     { get; set; } = string.Empty;  // "male" | "female"
    public int     AgeMonths  { get; set; }
    public decimal? WeightKg  { get; set; }
    public string? Color      { get; set; }
    public string? Notes      { get; set; }
    public bool    Vaccinated { get; set; }
    public string? Health     { get; set; }
    public string? PhotoUrl   { get; set; }
}
