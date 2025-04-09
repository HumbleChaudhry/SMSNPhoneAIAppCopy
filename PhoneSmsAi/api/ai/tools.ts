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