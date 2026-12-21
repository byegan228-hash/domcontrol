import { useEffect, useState } from "react";
import { AppStoreProvider, useAppStore } from "./store/AppStore";
import { AppLayout } from "./layouts/AppLayout";
import { AuthPage } from "./pages/AuthPage";
import { RoleDashboard } from "./dashboards/RoleDashboard";
import { RequestsPage, RequestDetail, CreateRequestPage } from "./pages/RequestsPage";
import { ComplexesPage } from "./pages/ComplexesPage";
import { FinancePage } from "./pages/FinancePage";
import { ParkingCleaningPage } from "./pages/ParkingCleaningPage";
import { MessagesPage, NotificationsPage } from "./pages/CommunicationPage";
import { GenericModulePage } from "./pages/GenericModulePage";
import { RegistrationPage } from "./pages/RegistrationPage";
import { ResidentDashboard, ResidentProfile } from "./pages/ResidentHome";
import {
  ResidentRequests,
  ResidentCreateRequest,
  ResidentAnnouncements,
  ResidentUtilities,
} from "./pages/ResidentSections";
import { ResidentParking, ResidentMessages } from "./pages/ResidentExtra";
import { BillsPage } from "./pages/BillsPage";
import { AboutPage, FaqPage } from "./pages/AboutFaq";
import { SettingsPage, PrivacyPage, StaffProfilePage } from "./pages/SettingsPage";
import { UsersPage, PermissionsPage, AnalyticsPage, AuditPage } from "./pages/AdminPages";
import { FeedbackPage } from "./pages/FeedbackPage";
import { WhatsNew } from "./pages/ExtraScreens";
import { MeterReadingsPage } from "./pages/MeterReadingsPage";
import { CHANGELOG, hasNewVersion, markChangelogSeen } from "./data/changelog";
import { MobileApp } from "./pages/MobileApp";
import { AnnouncementsPage } from "./pages/AnnouncementsPage";
import { AiAssistantPage } from "./pages/AiAssistantPage";
import { StaffPage } from "./pages/StaffPage";
import { ResidentsPage } from "./pages/ResidentsPage";
import {
  CompaniesPage,
  HistoryPage,
  ManagersPage,
  ReportsPage,
  UtilitiesPage,
} from "./pages/StaffModules";

function DomControl() {
  const { user, logout } = useAppStore();
  const [page, setPage] = useState("dashboard");
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [whatsNew, setWhatsNew] = useState(false);

  useEffect(() => {
    if (user && hasNewVersion()) setWhatsNew(true);
  }, [user?.id]);

  const closeWhatsNew = () => {
    setWhatsNew(false);
    if (CHANGELOG[0]) markChangelogSeen(CHANGELOG[0].version);
  };

  const navigate = (target: string) => {
    setSelectedRequest(null);
    setPage(target);
  };

  useEffect(() => {
    setPage("dashboard");
    setSelectedRequest(null);
    // Residents get the app-like UI on phones; staff keep the responsive desktop UI.
    const narrow = window.matchMedia("(max-width: 850px)").matches;
    setMobile(user?.role === "resident" && narrow);

    // Ярлыки установленного приложения: ?action=create-request|finance|announcements
    const action = new URLSearchParams(window.location.search).get("action");
    const actionPages: Record<string, string> = {
      "create-request": "create-request",
      finance: "finance",
      announcements: "announcements",
      requests: "requests",
      parking: "parking",
    };
    if (action && actionPages[action] && user) setPage(actionPages[action]);
  }, [user?.id, user?.role]);

  if (!user) return <AuthPage />;
  if (mobile) return <MobileApp onClose={() => setMobile(false)} />;
  let content: React.ReactNode;
  if (selectedRequest) {
    const closeDetail = () => {
      setSelectedRequest(null);
      if (user.role === "resident") {
        setMobile(true);
        return;
      }
    };
    content = <RequestDetail id={selectedRequest} onBack={closeDetail} />;
  } else if (page === "dashboard")
    content =
      user.role === "resident" ? (
        <ResidentDashboard />
      ) : (
        <RoleDashboard onNavigate={navigate} onOpenRequest={setSelectedRequest} />
      );
  else if (page === "requests" || page.startsWith("requests:")) {
    content =
      user.role === "resident" ? (
        <ResidentRequests onCreate={() => navigate("create-request")} />
      ) : (
        <RequestsPage
          key={page}
          filter={page.split(":")[1]}
          onOpen={setSelectedRequest}
          onCreate={() => navigate("create-request")}
        />
      );
  } else if (page === "create-request")
    content =
      user.role === "resident" ? (
        <ResidentCreateRequest
          onDone={() => {
            setMobile(true);
            setPage("requests");
          }}
          onCancel={() => navigate("requests")}
        />
      ) : (
        <CreateRequestPage onCreated={setSelectedRequest} onCancel={() => navigate("requests")} />
      );
  else if (page === "complexes")
    content = <ComplexesPage onOpen={(id) => navigate(id ? `complex:${id}` : "complexes")} />;
  else if (page.startsWith("complex:"))
    content = (
      <ComplexesPage
        selectedId={page.split(":")[1]}
        onOpen={(id) => navigate(id ? `complex:${id}` : "complexes")}
      />
    );
  else if (page === "finance" || page.startsWith("finance:"))
    content =
      user.role === "resident" ? (
        <BillsPage />
      ) : (
        <FinancePage mode={page.split(":")[1] || "all"} />
      );
  else if (page === "parking" || page === "cleaning")
    content =
      user.role === "resident" ? (
        <ResidentParking />
      ) : (
        <ParkingCleaningPage
          key={page}
          initialTab={page === "cleaning" ? "cleaning" : "parking"}
        />
      );
  else if (page === "messages")
    content = user.role === "resident" ? <ResidentMessages /> : <MessagesPage />;
  else if (page === "notifications")
    content = user.role === "resident" ? <ResidentAnnouncements /> : <NotificationsPage />;
  else if (page === "announcements" && user.role === "resident")
    content = <ResidentAnnouncements />;
  else if (page === "utilities" && user.role === "resident")
    content = <MeterReadingsPage />;
  else if (page === "utilities") content = <UtilitiesPage />;
  else if (page === "companies") content = <CompaniesPage />;
  else if (page === "managers") content = <ManagersPage />;
  else if (page === "reports") content = <ReportsPage />;
  else if (page === "history") content = <HistoryPage />;
  else if (page === "employees") content = <StaffPage />;
  else if (page === "residents") content = <ResidentsPage />;
  else if (page === "users")
    content = <UsersPage onRegister={() => navigate("register")} />;
  else if (page === "permissions") content = <PermissionsPage />;
  else if (page === "analytics") content = <AnalyticsPage />;
  else if (page === "audit") content = <AuditPage />;
  else if (page === "register")
    content = <RegistrationPage onCancel={() => navigate("dashboard")} />;
  else if (page === "resident-profile")
    content = <ResidentProfile onBack={() => navigate("dashboard")} onFeedback={() => navigate("feedback")} onWhatsNew={() => setWhatsNew(true)} />;
  else if (page === "profile") content = <StaffProfilePage />;
  else if (page === "settings")
    content = <SettingsPage />;
  else if (page === "about") content = <AboutPage onOpenFaq={() => navigate("faq")} />;  else if (page === "faq") content = <FaqPage onBack={() => navigate("dashboard")} />;
  else if (page === "privacy") content = <PrivacyPage onBack={() => navigate("faq")} />;
  else if (page === "feedback")
    content = <FeedbackPage onBack={() => navigate(user.role === "resident" ? "resident-profile" : "profile")} />;
  else if (page === "announcements") content = <AnnouncementsPage />;
  else if (page === "ai") content = <AiAssistantPage />;
  else content = <GenericModulePage key={page} page={page} onActionClick={navigate} />;
  return (
    <AppLayout page={page} setPage={navigate} onLogout={logout} onMobile={() => setMobile(true)}>
      {content}
      {whatsNew && <WhatsNew onClose={closeWhatsNew} />}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <DomControl />
    </AppStoreProvider>
  );
}
