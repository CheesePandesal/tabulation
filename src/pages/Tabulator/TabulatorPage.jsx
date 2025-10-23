import { useState, useEffect } from "react";
import withRoleProtection from "../../components/withRoleProtection";
import TabulatorHeader from "../../components/Tabulator/TabulatorHeader";
import TabulatorSidebar from "../../components/Tabulator/TabulatorSidebar";
import MrCastecrimPreliminaryScoring from "../../components/Tabulator/MrCastecrimPreliminaryScoring";
import MsCastecrimPreliminaryScoring from "../../components/Tabulator/MsCastecrimPreliminaryScoring";
import GenerateReport from "../../components/Tabulator/GenerateReport";
import GenerateMsCastecrimReport from "../../components/Tabulator/GenerateMsCastecrimReport";
import Awards from "../../components/Tabulator/Awards";
import DragMeToTheEnchantedRealm from "../../components/Tabulator/DragMeToTheEnchantedRealm";
import DolphinsGotTalent from "../../components/Tabulator/DolphinsGotTalent";

const TabulatorPageComponent = () => {
  const [activeSection, setActiveSection] = useState("preliminary");

  // Load active section from localStorage on component mount
  useEffect(() => {
    const savedActiveSection = localStorage.getItem("tabulator_active_section");
    if (savedActiveSection) {
      setActiveSection(savedActiveSection);
    }
  }, []);

  // Save active section to localStorage whenever it changes
  const handleSetActiveSection = (section) => {
    setActiveSection(section);
    localStorage.setItem("tabulator_active_section", section);
  };

  const renderContent = () => {
    switch (activeSection) {
      case "mr-castecrim-preliminary":
        return <MrCastecrimPreliminaryScoring />;
      case "ms-castecrim-preliminary":
        return <MsCastecrimPreliminaryScoring />;
      case "mr-castecrim-report":
        return <GenerateReport />;
      case "ms-castecrim-report":
        return <GenerateMsCastecrimReport />;
      case "awards":
        return <Awards />;
      case "drag-me-to-the-enchanted-realm":
        return <DragMeToTheEnchantedRealm />;
      case "dolphins-got-talent":
        return <DolphinsGotTalent />;
      default:
        return (
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Welcome to Tabulator Dashboard
            </h2>
            <p className="text-gray-600">
              Select a tool from the sidebar to get started.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-accent-50 to-primary-50">
      {/* Header */}
      <TabulatorHeader />

      {/* Main Content */}
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <TabulatorSidebar
          activeSection={activeSection}
          setActiveSection={handleSetActiveSection}
        />

        {/* Content Area */}
        <main className="flex-1 overflow-auto">
          <div className="bg-white rounded-lg shadow-sm m-4 h-[calc(100%-2rem)]">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

// Export with role protection - only Tabulators can access this page
const TabulatorPage = withRoleProtection(TabulatorPageComponent, ["Tabulator"]);

export default TabulatorPage;
