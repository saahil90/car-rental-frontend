# Car Rental Management System — React Frontend

React + Vite + Bootstrap 5 frontend for the `Car_Rental-MS` ASP.NET Core Web API backend.

## 1. Install & Run

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

## 2. Backend URL

The API base URL is set in `src/services/api.js`:

```js
export const BASE_URL = "http://localhost:5281/api";
```

This matches the `http` profile in your backend's `launchSettings.json`. If you run the
`https` profile instead, change it to `https://localhost:7206/api`.

## 3. IMPORTANT: Enable CORS on the backend

Your `Program.cs` currently has no CORS policy, so the browser **will block every
request** from this React app (running on port 5173) to your API (running on port 5281).
Add this to `Car_Rental-MS/Program.cs`, before `var app = builder.Build();`:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
```

And right after `var app = builder.Build();`, before `app.UseAuthorization();`, add:

```csharp
app.UseCors("AllowReactApp");
```

Without this, every page will show "Failed to load ... from the API" even if the backend
is running correctly.

## 4. Login

The Login page calls `POST /api/Users/Login?username=...&password=...` and expects a
`Users` row with a matching `Username`/`Password`. Use one of the users already in your
`Users` table to sign in (or add one first with SQL / Swagger).

## 5. Project Structure

```
src/
  assets/        static images/icons
  components/    reusable UI: FormModal, ConfirmModal, AlertMessage, ProtectedRoute
  context/       AuthContext (login state, persisted in localStorage)
  layouts/       MainLayout (sidebar + topbar + dark/light toggle)
  pages/         Dashboard, Login, Vehicles, Customers, Rentals, Payments, Users,
                 Reports, About
  routes/        AppRoutes (react-router-dom routes)
  services/      api.js (axios instance) + one file per entity
  utils/         validation.js (form validation helpers)
```

## 6. Pages ↔ Project Requirements

| Requirement page      | Implemented as                                   |
|------------------------|---------------------------------------------------|
| Dashboard / Home       | `pages/Dashboard.jsx`                             |
| Login                  | `pages/Login.jsx`                                 |
| List / Add / Update    | Each entity page (Vehicles, Customers, Rentals, Payments, Users) shows a list with search, and an Add/Edit modal form that handles both insert and update |
| About / Contact        | `pages/About.jsx`                                 |
| Report (filtering)     | `pages/Reports.jsx` — filter rentals by date range & customer, shows totals |

Every list page has: search, add, edit, delete, and required-field + format validation
(email, phone, positive numbers) before saving — matching the assignment's CRUD, search
and validation requirements.

## 7. New features added (role-based access, blacklist, charts)

**Backend change required:** the Customers table needs a `Status` column for
the blacklist feature to work. Run this SQL, and use the patched
`Models/Customer.cs` and `Data/CustomerHelper.cs` provided alongside this
project (or in the chat) — no changes needed to `CustomersController.cs`.

```sql
ALTER TABLE Customers
ADD Status NVARCHAR(20) NOT NULL DEFAULT 'Active';
```

- **Login**: has "Forgot password?" and "Create an account" links.
  - *Forgot Password* (`pages/ForgotPassword.jsx`) verifies the typed
    username + email against `GetUsers`, then calls `UpdateUser` to save a
    new password. No backend change needed, but be aware `GetUsers` already
    returns every password — fine for a course demo, not for production.
  - *Register* (`pages/Register.jsx`) calls the same `AddUser` endpoint, but
    always sends `role: "Staff"` — there is no role selector on this form, so
    self-registered accounts can never become Admin.

- **Role-based Dashboard** (`pages/Dashboard.jsx`):
  - Admin: Total Users, Total Revenue, Total Vehicles, Available Vehicles,
    Maintenance, a vehicle-status pie chart, and a revenue-by-month bar chart
    (via `recharts`).
  - Staff: Total Vehicles, Rented Vehicles, Maintenance, and the vehicle
    pie chart only — no revenue/user data is ever requested from the API for
    a staff session, so there's nothing sensitive to leak.

- **Users page**: wrapped in `components/AdminRoute.jsx` — a non-admin who
  types `/users` directly in the URL bar is redirected to `/dashboard`, and
  the "Users" link is hidden from the sidebar for non-admins.

- **Customers page**: added Total/Active/Blacklisted cards and a `Status`
  field. In `pages/Rentals.jsx`, blacklisted customers show up greyed-out
  and disabled in the customer dropdown, and submitting a rental for one is
  blocked with a validation message even if bypassed client-side.

- **Reports page**: now has tabs — Rentals (with the date/customer filter
  and totals), Vehicles, Customers, Payments. **Users are intentionally
  excluded** from every report tab.

- **About page**: added an editable "Group 3 - Project Team" section with
  placeholder names — open `src/pages/About.jsx` and replace them with your
  real teammates' names and roles.

## 8. Notes / things you may still want to adjust

- Passwords are stored and edited as plain text (matches the backend, which does the
  same) — fine for a course project, just be aware it's not production-safe.
- The `Login` page trusts whatever role/status comes back from the API; there's no
  route-level restriction by role (e.g. only Admins can see Users). Add that in
  `ProtectedRoute.jsx` if your grading rubric expects role-based access.
- `Rentals.jsx` has a "auto-calculate" button for Total Amount based on vehicle price ×
  number of days — you can remove it if you'd rather enter totals manually.
