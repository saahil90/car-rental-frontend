# Backend patch: Customer blacklist support

1. Run this SQL against your CarRentalMS database:

```sql
ALTER TABLE Customers
ADD Status NVARCHAR(20) NOT NULL DEFAULT 'Active';
```

2. Replace `Models/Customer.cs` in your backend project with `Customer.cs` from this folder.
3. Replace `Data/CustomerHelper.cs` in your backend project with `CustomerHelper.cs` from this folder.
4. No changes needed to `Controllers/CustomersController.cs`.
5. Rebuild and restart the backend.
