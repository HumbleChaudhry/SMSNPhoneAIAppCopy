// In the createMeeting function, add this validation
// Around line ~300-400 where the createMeeting tool is defined

// Ensure clientId is properly formatted
if (clientId === "null" || clientId === "") {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          success: false,
          message: "I need to save your contact information before booking an appointment. What's your name?"
        })
      }
    ],
    isError: true
  };
} 

// Check the createClient tool implementation

async function createClient(
  companyId: string,
  name: string,
  phone: string,
  // other parameters...
) {
  // Add logging to help debug
  console.log(`Creating client with name=${name}, phone=${phone}, companyId=${companyId}`);
  
  // Make sure error handling is robust
  if (!name || !phone || !companyId) {
    console.error("Missing required parameters for createClient:", { name, phone, companyId });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            success: false,
            message: "I need your full name to create your contact. Could you please provide it?"
          })
        }
      ],
      isError: true
    };
  }
  
  // Rest of the implementation...
} 