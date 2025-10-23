import { useState, useEffect } from "react";
import withRoleProtection from "../../components/withRoleProtection";
import JudgeHeader from "../../components/Judge/JudgeHeader";
import JudgeSidebar from "../../components/Judge/JudgeSidebar";
import MrCastecrimScoring from "../../components/Judge/MrCastecrimScoring";
import MsCastecrimScoring from "../../components/Judge/MsCastecrimScoring";
import BattleOfTalentsCategoryA from "../../components/Judge/BattleOfTalentsCategoryA";
import BattleOfTalentsCategoryB from "../../components/Judge/BattleOfTalentsCategoryB";
import DragScoring from "../../components/Judge/DragScoring";

const JudgePageComponent = () => {
  const [activeSection, setActiveSection] = useState("mr-castecrim");

  // Load active section from localStorage on component mount
  useEffect(() => {
    const savedActiveSection = localStorage.getItem("judge_active_section");
    if (savedActiveSection) {
      setActiveSection(savedActiveSection);
    }
  }, []);

  // Save active section to localStorage whenever it changes
  const handleSetActiveSection = (section) => {
    setActiveSection(section);
    localStorage.setItem("judge_active_section", section);
  };

  const renderContent = () => {
    switch (activeSection) {
      case "mr-castecrim":
        return <MrCastecrimScoring />;
      case "ms-castecrim":
        return <MsCastecrimScoring />;
      case "category-a":
        return <BattleOfTalentsCategoryA />;
      case "category-b":
        return <BattleOfTalentsCategoryB />;
      case "drag":
        return <DragScoring />;
      default:
        return (
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Welcome to Judge Dashboard
            </h2>
            <p className="text-gray-600">
              Select a category from the sidebar to get started.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 to-emerald-50">
      {/* Header */}
      <JudgeHeader />

      {/* Main Content */}
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <JudgeSidebar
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

// Export with role protection - only Judges can access this page
const JudgePage = withRoleProtection(JudgePageComponent, ["Judge"]);

export default JudgePage;
