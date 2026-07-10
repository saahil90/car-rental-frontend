import { useAuth } from "../context/AuthContext";

export default function About() {
  const { isAdmin } = useAuth();

  return (
    <div>
      {/* Hero */}
      <div
        className="rounded-4 p-4 p-md-5 mb-4 text-white"
        style={{ background: "linear-gradient(135deg, #0d6efd 0%, #1a2530 100%)" }}
      >
        <i className="bi bi-car-front-fill display-4"></i>
        <h2 className="fw-bold mt-2 mb-1">Car Rental Management System</h2>
        <p className="mb-0 opacity-75">
          A full-stack CRUD platform built with React, ASP.NET Core Web API and SQL
          Server — developed for the Advanced C# course project.
        </p>
      </div>

      {/* Feature highlights */}
      <div className="row g-3 mb-4">
        {[
          { icon: "bi-car-front", title: "Fleet Management", text: "Track every vehicle's status: available, rented, or in maintenance." },
          { icon: "bi-people", title: "Customer Records", text: "Manage customer profiles, including blacklist controls for reliability." },
          { icon: "bi-key", title: "Rental Tracking", text: "Follow each rental from active to returned, automatically." },
          { icon: "bi-cash-coin", title: "Payments & Refunds", text: "Collect payments, issue refunds, and track outstanding balances." },
        ].map((f) => (
          <div className="col-md-6 col-lg-3" key={f.title}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <i className={`bi ${f.icon} fs-2 text-primary mb-2 d-block`}></i>
                <h6 className="fw-semibold">{f.title}</h6>
                <p className="text-muted small mb-0">{f.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Admin-only system information panel */}
      {isAdmin && (
        <div className="card border-0 shadow-sm mb-4 border-start border-4 border-primary">
          <div className="card-body">
            <h5>
              <i className="bi bi-shield-lock me-2"></i>System Information
              <span className="badge text-bg-primary ms-2">Admin Only</span>
            </h5>
            <div className="row g-3 mt-1">
              <div className="col-md-3 col-6">
                <div className="text-muted small">Frontend</div>
                <div className="fw-semibold">React + Vite + Bootstrap 5</div>
              </div>
              <div className="col-md-3 col-6">
                <div className="text-muted small">Backend</div>
                <div className="fw-semibold">ASP.NET Core Web API</div>
              </div>
              <div className="col-md-3 col-6">
                <div className="text-muted small">Database</div>
                <div className="fw-semibold">SQL Server (ADO.NET)</div>
              </div>
              <div className="col-md-3 col-6">
                <div className="text-muted small">Environment</div>
                <div className="fw-semibold">Development</div>
              </div>
            </div>
            <p className="text-muted small mt-3 mb-0">
              This panel is only visible to Admin accounts — Staff logins never see
              system/environment details here.
            </p>
          </div>
        </div>
      )}

      {/* Team */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <h5>Group 3 - Project Team</h5>
          
          <div className="row g-3">
            {[
              { name: "Said Abdullahi Mohamed ", role: "Project Manager" },
              { name: "Sadia Mohamud Osman", role: "Database Design" },
              { name: "Said Abdullahi Mohamed / Mohamed Abdirizak Mohamed", role: "Backend Developer" },
              { name: "ENG. Yahye Adam / Said Abdullahi Mohamed / Mohamed Abdirizak Mohamed", role: "Frontend Developer" },
              { name: "Sacdia Mohamud Osman / ENG. Yahye Adam Mohamed", role: "Documentation" },
            ].map((member) => (
              <div className="col-md-6" key={member.name}>
                <div className="d-flex align-items-center gap-3 p-2 border rounded">
                  <i className="bi bi-person-circle fs-2 text-secondary"></i>
                  <div>
                    <div className="fw-semibold">{member.name}</div>
                    <div className="text-muted small">{member.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <h5>Contact</h5>
          <p className="mb-1"><i className="bi bi-envelope me-2"></i>support@carrentalms.local</p>
          <p className="mb-1"><i className="bi bi-telephone me-2"></i>+252 000 000 000</p>
          <p className="mb-0"><i className="bi bi-geo-alt me-2"></i>Mogadishu, Somalia</p>
        </div>
      </div>
    </div>
  );
}
