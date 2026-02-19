/**
 * Scheddor Importer - Content Script
 * 
 * Detects MyADA course tables and provides import functionality.
 */

// Read Scheddor API base URL from config.js (falls back to localhost if not set)
const SCHEddorBaseUrl = (globalThis.SCHEddorConfig && globalThis.SCHEddorConfig.baseUrl) || "http://localhost:3000";

// Track if button has been injected to avoid duplicates
let buttonInjected = false;

// Basket storage key
const BASKET_STORAGE_KEY = "scheddor_courseOptions_basket_v1";

/**
 * Get the current basket from localStorage
 */
function getBasket() {
  try {
    const stored = localStorage.getItem(BASKET_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("[Scheddor] Failed to read basket:", error);
    return [];
  }
}

/**
 * Save basket to localStorage
 */
function saveBasket(basket) {
  try {
    localStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(basket));
  } catch (error) {
    console.error("[Scheddor] Failed to save basket:", error);
  }
}

/**
 * Clear the basket
 */
function clearBasket() {
  try {
    localStorage.removeItem(BASKET_STORAGE_KEY);
  } catch (error) {
    console.error("[Scheddor] Failed to clear basket:", error);
  }
}

/**
 * Merge new courseOptions into the basket by courseId
 * If courseId already exists, merge unique sections by sectionId or crn
 */
function mergeIntoBasket(newCourseOptions) {
  const basket = getBasket();
  const basketMap = new Map();
  
  // Convert basket to map for easy lookup
  for (const co of basket) {
    if (co.courseId) {
      basketMap.set(co.courseId, co);
    }
  }
  
  // Merge new courseOptions
  for (const newCo of newCourseOptions) {
    if (!newCo.courseId) continue;
    
    const existing = basketMap.get(newCo.courseId);
    if (existing) {
      // Ensure sections array exists
      if (!existing.sections) {
        existing.sections = [];
      }
      
      // Merge sections: keep unique sections by sectionId or crn
      const existingSectionsMap = new Map();
      for (const section of existing.sections) {
        const key = section.sectionId || section.crn;
        if (key) {
          existingSectionsMap.set(key, section);
        }
      }
      
      // Add new sections that don't exist
      for (const newSection of newCo.sections || []) {
        const key = newSection.sectionId || newSection.crn;
        if (key && !existingSectionsMap.has(key)) {
          existing.sections.push(newSection);
        }
      }
    } else {
      // New course, add to basket
      basketMap.set(newCo.courseId, { ...newCo });
    }
  }
  
  // Convert back to array
  const mergedBasket = Array.from(basketMap.values());
  saveBasket(mergedBasket);
  return mergedBasket;
}

/**
 * Check if the page looks like a MyADA Browse Classes results page
 * Looks for a table with headers containing "CRN" and "Meeting Times"
 */
function isMyADACourseTable() {
  const tables = document.querySelectorAll("table");
  
  for (const table of tables) {
    // Check for header row (could be thead or first tr)
    const headerRow = table.querySelector("thead tr") || table.querySelector("tr");
    if (!headerRow) continue;
    
    const headerText = headerRow.textContent || "";
    const hasCRN = /crn/i.test(headerText);
    const hasMeetingTimes = /meeting\s*time/i.test(headerText);
    
    if (hasCRN && hasMeetingTimes) {
      return { table, headerRow };
    }
  }
  
  return null;
}

/**
 * Find column index by header text (case-insensitive, flexible matching)
 */
function findColumnIndex(headerRow, searchText) {
  const headers = Array.from(headerRow.querySelectorAll("th, td"));
  const searchRegex = new RegExp(searchText, "i");
  
  return headers.findIndex((header) => {
    return searchRegex.test(header.textContent || "");
  });
}

/**
 * Extract text content from a cell, cleaning up whitespace
 */
function getCellText(cell) {
  if (!cell) return "";
  return (cell.textContent || "").trim();
}

/**
 * Split course code like "PDEV 2302" into subject and number
 */
function splitCourseCode(courseCode) {
  const parts = (courseCode || "").trim().split(/\s+/);
  if (parts.length >= 2) {
    return {
      subject: parts[0],
      number: parts.slice(1).join(" "),
    };
  }
  return {
    subject: courseCode || "",
    number: "",
  };
}

/**
 * Parse the course table and extract rows
 */
function parseCourseTable(table, headerRow) {
  const rows = Array.from(table.querySelectorAll("tbody tr, tr")).filter((row) => {
    // Skip header row
    return !row.querySelector("th") && row !== headerRow;
  });
  
  // Find column indices by header text
  const colIndices = {
    title: findColumnIndex(headerRow, "title|course\\s*title|course\\s*name"),
    course: findColumnIndex(headerRow, "course|subject\\s*number|subject"),
    section: findColumnIndex(headerRow, "section|sec"),
    crn: findColumnIndex(headerRow, "crn"),
    instructor: findColumnIndex(headerRow, "instructor|professor|faculty"),
    meetingTimes: findColumnIndex(headerRow, "meeting\\s*time|schedule|days\\s*time"),
    campus: findColumnIndex(headerRow, "campus"),
    status: findColumnIndex(headerRow, "status|availability"),
    scheduleType: findColumnIndex(headerRow, "schedule\\s*type|type|class\\s*type"),
    attribute: findColumnIndex(headerRow, "attribute|attr"),
  };
  
  const scrapedRows = [];
  
  for (const row of rows) {
    const cells = Array.from(row.querySelectorAll("td, th"));
    
    // Skip if row has no data cells
    if (cells.length === 0) continue;
    
    const getCell = (index) => {
      return index >= 0 && index < cells.length ? cells[index] : null;
    };
    
    const courseCode = getCellText(getCell(colIndices.course));
    const crn = getCellText(getCell(colIndices.crn));
    
    // Skip rows without course code or CRN (likely not valid course rows)
    if (!courseCode && !crn) continue;
    
    const { subject, number } = splitCourseCode(courseCode);
    
    const scrapedRow = {
      title: getCellText(getCell(colIndices.title)) || "",
      course: courseCode,
      subject,
      number,
      section: getCellText(getCell(colIndices.section)) || "",
      crn,
      instructor: getCellText(getCell(colIndices.instructor)) || "",
      meetingTimes: getCellText(getCell(colIndices.meetingTimes)) || "",
      campus: getCellText(getCell(colIndices.campus)) || "",
      status: getCellText(getCell(colIndices.status)) || "",
      scheduleType: getCellText(getCell(colIndices.scheduleType)) || "",
      attribute: getCellText(getCell(colIndices.attribute)) || "",
    };
    
    // Only add if we have at least course code or CRN
    if (scrapedRow.course || scrapedRow.crn) {
      scrapedRows.push(scrapedRow);
    }
  }
  
  return scrapedRows;
}

/**
 * Show a toast notification
 */
function showToast(message, type = "success") {
  // Remove existing toast if any
  const existingToast = document.getElementById("scheddor-toast");
  if (existingToast) {
    existingToast.remove();
  }
  
  const toast = document.createElement("div");
  toast.id = "scheddor-toast";
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === "error" ? "#dc2626" : "#16a34a"};
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    max-width: 400px;
    word-wrap: break-word;
  `;
  
  document.body.appendChild(toast);
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.transition = "opacity 0.3s";
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 300);
    }
  }, 5000);
}

/**
 * Handle import button click
 */
async function handleImport(table, headerRow) {
  try {
    const scrapedRows = parseCourseTable(table, headerRow);
    
    if (scrapedRows.length === 0) {
      showToast("No course data found in table", "error");
      return;
    }
    
    // Show loading state
    showToast("Importing courses...", "success");
    
    // POST to Scheddor API
    const response = await fetch(`${SCHEddorBaseUrl}/api/import/myada`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        scrapedRows,
      }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      const errorMessage = data.error || `Error ${response.status}: ${response.statusText}`;
      showToast(`Import failed: ${errorMessage}`, "error");
      return;
    }
    
    // Success - check for courseOptions
    if (!data.courseOptions || !Array.isArray(data.courseOptions) || data.courseOptions.length === 0) {
      showToast("No courseOptions returned from API", "error");
      return;
    }
    
    // Merge into basket
    const mergedBasket = mergeIntoBasket(data.courseOptions);
    const addedCourseCount = data.courseOptions.length;
    const basketCount = mergedBasket.length;
    
    // Copy basket JSON to clipboard (fallback)
    const basketJson = JSON.stringify({ courseOptions: mergedBasket }, null, 2);
    try {
      await navigator.clipboard.writeText(basketJson);
    } catch (clipboardError) {
      console.error("[Scheddor] Failed to copy basket to clipboard:", clipboardError);
    }
    
    // Open Scheddor tab and send basket data
    const scheddorUrl = `${SCHEddorBaseUrl}?myadaBasket=true`;
    const scheddorWindow = window.open(scheddorUrl, "_blank");
    
    // Send message to Scheddor window after it loads
    if (scheddorWindow) {
      // Wait a bit for the page to load, then send message
      setTimeout(() => {
        try {
          scheddorWindow.postMessage(
            {
              type: "SCHEddor_BASKET_UPDATE",
              courseOptions: mergedBasket,
            },
            SCHEddorBaseUrl
          );
        } catch (error) {
          console.error("[Scheddor] Failed to postMessage to Scheddor window:", error);
          // Fallback: data is in clipboard, user can paste
        }
      }, 1000);
    }
    
    showToast(`Added ${addedCourseCount} course${addedCourseCount !== 1 ? "s" : ""} • Basket: ${basketCount} course${basketCount !== 1 ? "s" : ""} • Opening Scheddor...`, "success");
  } catch (error) {
    console.error("[Scheddor] Import error:", error);
    showToast(`Import failed: ${error.message}`, "error");
  }
}

/**
 * Create a styled button element
 */
function createButton(text, onClick, backgroundColor = "#16a34a", hoverColor = "#15803d") {
  const button = document.createElement("button");
  button.textContent = text;
  button.style.cssText = `
    background: ${backgroundColor};
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    transition: background-color 0.2s;
    margin-right: 8px;
  `;
  
  button.addEventListener("mouseenter", () => {
    button.style.background = hoverColor;
  });
  
  button.addEventListener("mouseleave", () => {
    button.style.background = backgroundColor;
  });
  
  button.addEventListener("click", onClick);
  
  return button;
}

/**
 * Handle copy basket to clipboard
 */
async function handleCopyBasket() {
  try {
    const basket = getBasket();
    if (basket.length === 0) {
      showToast("Basket is empty", "error");
      return;
    }
    
    const jsonText = JSON.stringify({ courseOptions: basket }, null, 2);
    
    try {
      await navigator.clipboard.writeText(jsonText);
      showToast(`Copied basket • ${basket.length} course${basket.length !== 1 ? "s" : ""}`, "success");
    } catch (clipboardError) {
      console.error("[Scheddor] Clipboard copy failed:", clipboardError);
      console.log("[Scheddor] Basket JSON:", jsonText);
      showToast("Copy failed (check console)", "error");
    }
  } catch (error) {
    console.error("[Scheddor] Copy basket error:", error);
    showToast("Failed to copy basket", "error");
  }
}

/**
 * Handle clear basket
 */
function handleClearBasket() {
  clearBasket();
  showToast("Basket cleared", "success");
}

/**
 * Create and inject the import button
 */
function injectImportButton(table) {
  if (buttonInjected) return;
  
  // Create button container
  const buttonContainer = document.createElement("div");
  buttonContainer.style.cssText = `
    margin-bottom: 16px;
    display: flex;
    justify-content: flex-start;
    flex-wrap: wrap;
    gap: 8px;
  `;
  
  // Create "Import to Scheddor" button
  const importButton = createButton("Import to Scheddor", () => {
    const tableInfo = isMyADACourseTable();
    if (tableInfo) {
      handleImport(tableInfo.table, tableInfo.headerRow);
    } else {
      showToast("Could not find course table", "error");
    }
  });
  
  // Create "Copy Basket JSON" button
  const copyBasketButton = createButton("Copy Basket JSON", handleCopyBasket, "#2563eb", "#1d4ed8");
  
  // Create "Clear Basket" button
  const clearBasketButton = createButton("Clear Basket", handleClearBasket, "#dc2626", "#b91c1c");
  
  buttonContainer.appendChild(importButton);
  buttonContainer.appendChild(copyBasketButton);
  buttonContainer.appendChild(clearBasketButton);
  
  // Insert before the table
  if (table.parentNode) {
    table.parentNode.insertBefore(buttonContainer, table);
    buttonInjected = true;
  }
}

/**
 * Initialize: Check for course table and inject button if found
 */
function init() {
  // Only run once per page load
  if (buttonInjected) return;
  
  const tableInfo = isMyADACourseTable();
  if (tableInfo) {
    injectImportButton(tableInfo.table);
  }
}

// Run on page load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

// Also run on dynamic content changes (SPA navigation, etc.)
const observer = new MutationObserver(() => {
  if (!buttonInjected) {
    init();
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});

