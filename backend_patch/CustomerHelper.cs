using Car_Rental_MS.Models;
using Microsoft.Data.SqlClient;

namespace Car_Rental_MS.Data
{
    public class CustomerHelper
    {
        string conStr = "Data Source=DESKTOP-SM53D7S\\SAACID;Initial Catalog=CarRentalMS;Integrated Security=True;Encrypt=True;TrustServerCertificate=True";

        SqlConnection con;
        SqlCommand cmd;
        SqlDataReader dr;
        string query;

        public CustomerHelper()
        {
            con = new SqlConnection(conStr);
        }


        //=========================================//
        // Get All Customers                       //
        //=========================================//
        public Response GetCustomers()
        {
            Response res = new Response();

            try
            {
                List<Customer> list = new List<Customer>();

                query = "SELECT * FROM Customers";
                cmd = new SqlCommand(query, con);
                con.Open();
                dr = cmd.ExecuteReader();
                while (dr.Read())
                {
                    Customer customer = new Customer();

                    customer.CustomerId = Convert.ToInt32(dr["CustomerId"]);
                    customer.FullName = dr["FullName"].ToString();
                    customer.Phone = dr["Phone"].ToString();
                    customer.Email = dr["Email"].ToString();
                    customer.Address = dr["Address"].ToString();
                    customer.LicenseNumber = dr["LicenseNumber"].ToString();
                    customer.Status = dr["Status"].ToString();

                    list.Add(customer);
                }

                dr.Close();

                res.Status = true;
                res.Message = "Customers retrieved successfully.";
                res.Data = list;
            }
            catch (Exception ex)
            {
                res.Status = false;
                res.Message = ex.Message;
            }
            finally
            {
                if (con.State == System.Data.ConnectionState.Open)
                    con.Close();
            }

            return res;
        }

        //=========================================//
        // Add Customer                           //
        //=========================================//
        public Response AddCustomer(Customer customer)
        {
            Response res = new Response();

            try
            {
                query = "INSERT INTO Customers (FullName, Phone, Email, Address, LicenseNumber, Status) " +
                        "VALUES (@FullName, @Phone, @Email, @Address, @LicenseNumber, @Status)";

                cmd = new SqlCommand(query, con);

                cmd.Parameters.AddWithValue("@FullName", customer.FullName);
                cmd.Parameters.AddWithValue("@Phone", customer.Phone);
                cmd.Parameters.AddWithValue("@Email", customer.Email);
                cmd.Parameters.AddWithValue("@Address", customer.Address);
                cmd.Parameters.AddWithValue("@LicenseNumber", customer.LicenseNumber);
                cmd.Parameters.AddWithValue("@Status", string.IsNullOrEmpty(customer.Status) ? "Active" : customer.Status);

                con.Open();
                int rows = cmd.ExecuteNonQuery();

                if (rows > 0)
                {
                    res.Status = true;
                    res.Message = "Customer added successfully.";
                }
                else
                {
                    res.Status = false;
                    res.Message = "Failed to add customer.";
                }
            }
            catch (Exception ex)
            {
                res.Status = false;
                res.Message = ex.Message;
            }
            finally
            {
                if (con.State == System.Data.ConnectionState.Open)
                    con.Close();
            }

            return res;
        }


        //=========================================//
        // Update Customer                        //
        //=========================================//
        public Response UpdateCustomer(Customer customer)
        {
            Response res = new Response();

            try
            {
                query = "UPDATE Customers SET FullName=@FullName, Phone=@Phone, Email=@Email, " +
                        "Address=@Address, LicenseNumber=@LicenseNumber, Status=@Status WHERE CustomerId=@CustomerId";

                cmd = new SqlCommand(query, con);

                cmd.Parameters.AddWithValue("@CustomerId", customer.CustomerId);
                cmd.Parameters.AddWithValue("@FullName", customer.FullName);
                cmd.Parameters.AddWithValue("@Phone", customer.Phone);
                cmd.Parameters.AddWithValue("@Email", customer.Email);
                cmd.Parameters.AddWithValue("@Address", customer.Address);
                cmd.Parameters.AddWithValue("@LicenseNumber", customer.LicenseNumber);
                cmd.Parameters.AddWithValue("@Status", string.IsNullOrEmpty(customer.Status) ? "Active" : customer.Status);

                con.Open();
                int rows = cmd.ExecuteNonQuery();

                if (rows > 0)
                {
                    res.Status = true;
                    res.Message = "Customer updated successfully.";
                }
                else
                {
                    res.Status = false;
                    res.Message = "Customer not found or not updated.";
                }
            }
            catch (Exception ex)
            {
                res.Status = false;
                res.Message = ex.Message;
            }
            finally
            {
                if (con.State == System.Data.ConnectionState.Open)
                    con.Close();
            }

            return res;
        }

        //=========================================//
        // Delete Customer                        //
        //=========================================//
        public Response DeleteCustomer(int customerId)
        {
            Response res = new Response();

            try
            {
                query = "DELETE FROM Customers WHERE CustomerId=@CustomerId";

                cmd = new SqlCommand(query, con);
                cmd.Parameters.AddWithValue("@CustomerId", customerId);
                con.Open();
                int rows = cmd.ExecuteNonQuery();

                if (rows > 0)
                {
                    res.Status = true;
                    res.Message = "Customer deleted successfully.";
                }
                else
                {
                    res.Status = false;
                    res.Message = "Customer not found.";
                }
            }
            catch (Exception ex)
            {
                res.Status = false;
                res.Message = ex.Message;
            }
            finally
            {
                if (con.State == System.Data.ConnectionState.Open)
                    con.Close();
            }

            return res;
        }

    }
}
