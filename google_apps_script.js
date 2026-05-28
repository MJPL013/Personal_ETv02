/**
 * Google Apps Script for LedgerMod (Google Sheets DB Connector)
 * 
 * Instructions:
 * 1. Open Google Sheets.
 * 2. Click Extensions > Apps Script.
 * 3. Delete any default code in the editor.
 * 4. Paste this code into Code.gs.
 * 5. Click Deploy > New Deployment.
 * 6. Under "Select type", select "Web app".
 * 7. Set:
 *    - Description: LedgerMod Sync API v1
 *    - Execute as: Me (your email)
 *    - Who has access: Anyone
 * 8. Click Deploy, authorize permissions, and copy the Web App URL.
 * 9. Paste the Web App URL in LedgerMod Settings to connect.
 * 
 * Note: The script automatically creates the tabs "Transactions_Master" and
 * "Transaction_Splits" with the correct headers when you sync or test connection!
 */

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    
    // Get active spreadsheet and ensure both relational sheets exist
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    let masterSheet = ss.getSheetByName("Transactions_Master");
    if (!masterSheet) {
      masterSheet = ss.insertSheet("Transactions_Master");
      masterSheet.appendRow([
        "Transaction_ID", 
        "Date", 
        "Global_Description", 
        "Payer", 
        "Paid_To", 
        "Debit", 
        "Credit", 
        "Total_Amount", 
        "Mode"
      ]);
      masterSheet.getRange(1, 1, 1, 9).setFontWeight("bold");
    }
    
    let splitsSheet = ss.getSheetByName("Transaction_Splits");
    if (!splitsSheet) {
      splitsSheet = ss.insertSheet("Transaction_Splits");
      splitsSheet.appendRow([
        "Split_ID", 
        "Master_TXN_ID", 
        "Amount", 
        "Parent_Category", 
        "Sub_Tag", 
        "Owed_By"
      ]);
      splitsSheet.getRange(1, 1, 1, 6).setFontWeight("bold");
    }
    
    if (action === "validateConnection") {
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        message: "Connected successfully!" 
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "saveTransaction") {
      const master = payload.master;
      const splits = payload.splits;
      
      // Append Master transaction row
      masterSheet.appendRow([
        master.Transaction_ID,
        master.Date,
        master.Global_Description,
        master.Payer,
        master.Paid_To,
        master.Debit,
        master.Credit,
        master.Total_Amount,
        master.Mode
      ]);
      
      // Append splits transaction rows
      splits.forEach(function(split) {
        splitsSheet.appendRow([
          split.Split_ID,
          split.Master_TXN_ID,
          split.Amount,
          split.Parent_Category,
          split.Sub_Tag,
          split.Owed_By
        ]);
      });
      
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        message: "Transaction saved successfully!" 
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "deleteTransaction") {
      const transactionId = payload.transactionId;
      
      // Delete matching rows from Transactions_Master (Transaction_ID is column 1)
      deleteRowsById(masterSheet, 1, transactionId);
      
      // Delete matching rows from Transaction_Splits (Master_TXN_ID is column 2)
      deleteRowsById(splitsSheet, 2, transactionId);
      
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        message: "Transaction deleted successfully!" 
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: "Unknown action: " + action 
    })).setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: error.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function deleteRowsById(sheet, columnIndex, idValue) {
  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][columnIndex - 1] === idValue) {
      sheet.deleteRow(i + 1);
    }
  }
}

function doGet(e) {
  return ContentService.createTextOutput("LedgerMod Sheets API Service is Running.")
    .setMimeType(ContentService.MimeType.TEXT);
}
