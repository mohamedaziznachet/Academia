import { AppProvider, useApp } from "./context/AppContext";
import { Shell } from "./components/layout/Shell";
import { LoginView } from "./components/views/LoginView";
import { DashboardView } from "./components/views/DashboardView";
import { StudentsView } from "./components/views/StudentsView";
import { TeachersView } from "./components/views/TeachersView";
import { StudentDrawer } from "./components/views/StudentDrawer";
import { StudentDetailDrawer } from "./components/views/StudentDetailDrawer";
import { CatalogView } from "./components/views/CatalogView";
import { SubjectModal } from "./components/views/SubjectModal";
import { CourseDetailModal } from "./components/views/CourseDetailModal";
import { GradesView } from "./components/views/GradesView";
import { JuryView } from "./components/views/JuryView";
import { PortalView } from "./components/views/PortalView";
import { StudentClaimModal } from "./components/views/StudentClaimModal";
import { ClaimsView } from "./components/views/ClaimsView";
import { RegistrationsView } from "./components/views/RegistrationsView";
import { ReportsView } from "./components/views/ReportsView";
import { TranscriptModal } from "./components/views/TranscriptModal";
import { GlobalSearchModal } from "./components/common/GlobalSearchModal";
import { Icon } from "./components/common/Icon";

function MainContent() {
  const {
    loggedIn,
    view,
    role,
    toastMessage,
    studentDrawer,
    subjectModal,
    claimModal,
    transcriptStudentId,
    selectedStudentForDetailId,
    selectedSubjectForDetailCode,
  } = useApp();

  if (!loggedIn) return <LoginView />;

  // Filtrage d'accès aux vues selon les rôles (RBAC)
  const renderView = () => {
    // 1. Périmètre Étudiant
    if (role === "Étudiant") {
      switch (view) {
        case "portal":
          return <PortalView />;
        case "claims":
          return <ClaimsView />;
        case "catalog":
          return <CatalogView />;
        default:
          return <PortalView />;
      }
    }

    // 2. Périmètre Enseignant
    if (role === "Enseignant") {
      switch (view) {
        case "dashboard":
          return <DashboardView />;
        case "grades":
          return <GradesView />;
        case "catalog":
          return <CatalogView />;
        case "students":
          return <StudentsView />;
        case "claims":
          return <ClaimsView />;
        default:
          return <DashboardView />;
      }
    }

    // 3. Périmètre Scolarité Centrale & Jury (Administration)
    switch (view) {
      case "dashboard":
        return <DashboardView />;
      case "students":
        return <StudentsView />;
      case "teachers":
        return <TeachersView />;
      case "catalog":
        return <CatalogView />;
      case "grades":
        return <GradesView />;
      case "jury":
        return <JuryView />;
      case "claims":
        return <ClaimsView />;
      case "registrations":
        return <RegistrationsView />;
      case "reports":
        return <ReportsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <Shell>
      {toastMessage && (
        <div className="toast">
          <Icon name="check" size={18} />
          <div>
            <strong>Notification Système</strong>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {renderView()}

      {/* Slide-over Drawers & Modals sécurisés par rôle */}
      {studentDrawer && role === "Administration" && <StudentDrawer />}
      {selectedStudentForDetailId && <StudentDetailDrawer />}
      {subjectModal && role === "Administration" && <SubjectModal />}
      {selectedSubjectForDetailCode && <CourseDetailModal />}
      {claimModal && <StudentClaimModal />}
      {transcriptStudentId && <TranscriptModal />}

      {/* Global Command Palette / Search Modal (⌘K) */}
      <GlobalSearchModal />
    </Shell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
