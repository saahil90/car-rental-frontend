namespace Car_Rental_MS.Models
{
    public class Customer
    {
        public int CustomerId { get; set; }

        public string FullName { get; set; }

        public string Phone { get; set; }

        public string Email { get; set; }

        public string Address { get; set; }

        public string LicenseNumber { get; set; }

        public string Status { get; set; } // "Active" or "Blacklisted"
    }
}
