import {
  ClipboardList,
  BarChart3,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";

const TabulatorSidebar = ({ activeSection, setActiveSection }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState({});

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const toggleCategory = (categoryId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const handleItemClick = (itemId) => {
    setActiveSection(itemId);
    setIsMobileMenuOpen(false); // Close mobile menu after selection
  };

  const handleCategoryClick = (item) => {
    if (item.hasSubcategories) {
      toggleCategory(item.id);
    } else {
      handleItemClick(item.id);
    }
  };

  const handleSubcategoryClick = (subcategoryId) => {
    handleItemClick(subcategoryId);
  };

  const sidebarItems = [
    {
      id: "preliminary",
      label: "Preliminary",
      icon: ClipboardList,
      hasSubcategories: true,
      subcategories: [
        { id: "mr-castecrim-preliminary", label: "MR.CASTECRIM (PRELIMINARY)" },
        { id: "ms-castecrim-preliminary", label: "MS.CASTECRIM (PRELIMINARY)" },
      ],
    },
    {
      id: "generate-report",
      label: "Generate Report",
      icon: BarChart3,
      hasSubcategories: true,
      subcategories: [
        { id: "mr-castecrim-report", label: "MR.CASTECRIM REPORT" },
        { id: "ms-castecrim-report", label: "MS.CASTECRIM REPORT" },
        { id: "awards", label: "AWARDS" },
        {
          id: "drag-me-to-the-enchanted-realm",
          label: "DRAG ME TO THE ENCHANTED REALM",
        },
        { id: "dolphins-got-talent", label: "DOLPHIN'S GOT TALENT" },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Hamburger Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={toggleMobileMenu}
          className="p-2 bg-white rounded-lg shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
        >
          {isMobileMenuOpen ? (
            <X className="h-6 w-6 text-gray-700" />
          ) : (
            <Menu className="h-6 w-6 text-gray-700" />
          )}
        </button>
      </div>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 backdrop-blur-sm bg-opacity-20 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <div
        className={`lg:hidden fixed top-0 left-0 h-full w-80 bg-white shadow-xl border-r border-gray-200 z-50 transform transition-transform duration-300 ease-in-out ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Tabulator Tools
            </h2>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <X className="h-5 w-5 text-gray-600" />
            </button>
          </div>
          <nav className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isExpanded = expandedCategories[item.id];
              const isActive =
                activeSection === item.id ||
                (item.subcategories &&
                  item.subcategories.some((sub) => activeSection === sub.id));

              return (
                <div key={item.id}>
                  <button
                    onClick={() => handleCategoryClick(item)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                      isActive
                        ? "bg-blue-100 text-blue-700 border-r-2 border-blue-500"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <div className="flex items-center">
                      <Icon className="h-5 w-5 mr-3" />
                      {item.label}
                    </div>
                    {item.hasSubcategories && (
                      <div className="ml-2">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </div>
                    )}
                  </button>

                  {/* Subcategories */}
                  {item.hasSubcategories && isExpanded && (
                    <div className="ml-6 mt-1 space-y-1">
                      {item.subcategories.map((subcategory) => (
                        <button
                          key={subcategory.id}
                          onClick={() => handleSubcategoryClick(subcategory.id)}
                          className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                            activeSection === subcategory.id
                              ? "bg-blue-100 text-blue-700 border-r-2 border-blue-500"
                              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                          }`}
                        >
                          <ChevronRight className="h-3 w-3 mr-2" />
                          {subcategory.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-64 bg-white shadow-lg border-r border-gray-200 h-full">
        <div className="p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Tabulator Tools
          </h2>
          <nav className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isExpanded = expandedCategories[item.id];
              const isActive =
                activeSection === item.id ||
                (item.subcategories &&
                  item.subcategories.some((sub) => activeSection === sub.id));

              return (
                <div key={item.id}>
                  <button
                    onClick={() => handleCategoryClick(item)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                      isActive
                        ? "bg-blue-100 text-blue-700 border-r-2 border-blue-500"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <div className="flex items-center">
                      <Icon className="h-5 w-5 mr-3" />
                      {item.label}
                    </div>
                    {item.hasSubcategories && (
                      <div className="ml-2">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </div>
                    )}
                  </button>

                  {/* Subcategories */}
                  {item.hasSubcategories && isExpanded && (
                    <div className="ml-6 mt-1 space-y-1">
                      {item.subcategories.map((subcategory) => (
                        <button
                          key={subcategory.id}
                          onClick={() => handleSubcategoryClick(subcategory.id)}
                          className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                            activeSection === subcategory.id
                              ? "bg-blue-100 text-blue-700 border-r-2 border-blue-500"
                              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                          }`}
                        >
                          <ChevronRight className="h-3 w-3 mr-2" />
                          {subcategory.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
};

export default TabulatorSidebar;
