import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio, { twiml } from 'twilio';
import { supabase } from '../../lib/supabase-api';

interface CallParticipant {
  sid: string;
  status: string;
  muted: boolean;
  hold: boolean;
  dateCreated: string;
}

// Helper function to set CORS headers
const setCorsHeaders = (res: VercelResponse) => {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
};

// Handle OPTIONS requests
const handleOptions = (res: VercelResponse) => {
  console.log('Handling OPTIONS request');
  return res.status(200).end();
};

// Get Twilio client
const getTwilioClient = () => {
  return twilio(
    process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE,
    process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE
  );
};

// Add a helper function to get company data by ID, bypassing RLS
async function getCompanyById(companyId: string) {
  try {
    console.log('Attempting to fetch company using security definer function...');
    const { data, error } = await supabase
      .rpc('find_company_by_id', { company_id_param: companyId });
    
    if (error) {
      console.error('Error fetching company with security definer function:', error);
      console.log('Request parameters:', { companyId });
      return null;
    }
    
    if (!data || (Array.isArray(data) && data.length === 0)) {
      console.error('No company found with security definer function');
      return null;
    }

    // Handle either single object or array result
    const company = Array.isArray(data) ? data[0] : data;
    console.log(`Found company using security definer function: ${company.name} (${company.id})`);
    return company;
  } catch (error) {
    console.error('Error in getCompanyById function:', error);
    return null;
  }
}

// Helper function to get active companies bypassing RLS
async function getActiveCompanies() {
  try {
    console.log('Attempting to fetch active companies using security definer function...');
    const { data, error } = await supabase
      .rpc('find_active_companies')
      .limit(10);
    
    if (error) {
      console.error('Error fetching active companies with security definer function:', error);
      return null;
    }
    
    console.log(`Found ${data?.length || 0} active companies using security definer function`);
    return data as Array<{ id: string, name: string, status: string, twilio_phone_number?: string }>;
  } catch (error) {
    console.error('Error in getActiveCompanies function:', error);
    return null;
  }
}

// Handle voice call initiation
const handleVoiceCall = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== VOICE CALL API START ===');
  
  try {
    const { to, from, userId, companyId, source } = req.body;

    if (!to) {
      return res.status(400).json({ error: 'Missing required parameter: to' });
    }

    console.log('Voice call request:', { to, from, userId, companyId, source });

    // Format phone number
    let formattedTo = to;
    if (!to.startsWith('+')) {
      // Assume it's a US number if no country code
      formattedTo = `+1${to.replace(/\D/g, '')}`;
    }

    // Determine which phone number to use
    let twilioNumber;
    

    if (from) {
      twilioNumber = from;
      console.log('Using provided from number:', twilioNumber);
    } else if (companyId) {
      console.log('Looking up company Twilio number for company ID:', companyId);
      
      // Use the security definer function instead of direct query
      const company = await getCompanyById(companyId);
      
      if (!company) {
        console.log('Failed to find company with security definer. Trying to get any active company...');
        
        // Fallback to any active company
        const activeCompanies = await getActiveCompanies();
        
        if (!activeCompanies || activeCompanies.length === 0) {
          console.error('No active companies found');
          return res.status(404).json({ error: 'No company found' });
        }
        
        // Find a company with a Twilio number
        const companyWithPhone = activeCompanies.find(c => c.twilio_phone_number);
        
        if (!companyWithPhone || !companyWithPhone.twilio_phone_number) {
          console.error('No company with a Twilio number found');
          return res.status(400).json({ error: 'No company with a Twilio phone number found' });
        }
        
        twilioNumber = companyWithPhone.twilio_phone_number;
        console.log(`Using Twilio number from active company: ${companyWithPhone.name}:`, twilioNumber);
      } else {
        console.log('Company found, checking for Twilio number:', company);
        
        if (!company.twilio_phone_number) {
          console.error('Company does not have a Twilio phone number configured');
          return res.status(400).json({ error: 'Company does not have a Twilio phone number configured' });
        }
        
        twilioNumber = company.twilio_phone_number;
        console.log('Using Twilio number from specified company:', twilioNumber);
      }
    } else {
      // Use the default Twilio number from env
      twilioNumber = process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER;
      console.log('No company ID or from number provided, using default Twilio number from env:', twilioNumber);
      
      if (!twilioNumber) {
        console.error('No Twilio phone number available in environment variables');
        return res.status(500).json({ error: 'No Twilio phone number available' });
      }
    }

    console.log('Final Twilio number being used for call:', twilioNumber);

    const twilioClient = getTwilioClient();
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app';

    // Initiate the call
    console.log('Initiating Twilio call with parameters:', {
      to: formattedTo,
      from: twilioNumber,
      url: `${baseUrl}/api/twilio/call-service?action=twiml`,
      statusCallback: `${baseUrl}/api/twilio/call-service?action=status-callback`
    });
    
    const call = await twilioClient.calls.create({
      to: formattedTo,
      from: twilioNumber,
      url: `${baseUrl}/api/twilio/call-service?action=twiml`,
      statusCallback: `${baseUrl}/api/twilio/call-service?action=status-callback`,
      statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed'],
      statusCallbackMethod: 'POST',
      recordingStatusCallback: `${baseUrl}/api/twilio/recording-status-callback`,
      recordingStatusCallbackMethod: 'POST'
    });

    console.log('Call initiated successfully:', { callSid: call.sid });

    // Record the call in the database
    if (userId && companyId) {
      console.log('Storing call log in database...');
      const { error: callLogError } = await supabase
        .from('call_logs')
        .insert({
          call_sid: call.sid,
          from_number: twilioNumber,
          to_number: formattedTo,
          user_id: userId,
          company_id: companyId,
          status: 'initiated',
          source: source || 'app'
        });

      if (callLogError) {
        console.error('Error recording call log:', callLogError);
      } else {
        console.log('✅ Call log stored successfully');
      }
    } else {
      console.log('Skipping call log creation - missing userId or companyId');
    }

    return res.status(200).json({
      success: true,
      callSid: call.sid,
      from: twilioNumber,
      to: formattedTo
    });
  } catch (error) {
    console.error('Error initiating voice call:', error);
    return res.status(500).json({ 
      error: 'Failed to initiate voice call',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== VOICE CALL API END ===');
  }
};

// Handle generating TwiML for call
const handleVoiceTwiml = async (req: VercelRequest, res: VercelResponse) => {
  console.log('Voice TwiML request received:', req.body);
  
  // Get parameters from the request
  const { To, From, CallSid } = req.body;
  
  // Create a new TwiML response
  const response = new twiml.VoiceResponse();
  
  try {
    // Set voice language and text
    response.say({
      voice: 'alice',
      language: 'en-US'
    }, 'Thank you for using Client Comm. Your call is being connected.');
    
    // Add a pause for a more natural conversation
    response.pause({ length: 1 });
    
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app';
    
    // Create a dial element
    const dial = response.dial({
      callerId: From,
      timeLimit: 14400, // 4 hour max call duration
      record: 'record-from-answer', // Record the call after it's answered
      recordingStatusCallback: `${baseUrl}/api/twilio/recording-status-callback`,
      recordingStatusCallbackMethod: 'POST'
    });
    
    // Add the destination number
    dial.number(To);
    
    // Set headers to serve XML content
    res.setHeader('Content-Type', 'text/xml');
    
    // Send the TwiML as the response
    return res.send(response.toString());
  } catch (error) {
    console.error('Error generating TwiML:', error);
    
    // In case of error, return a simple response
    response.say('We apologize, but there was an error processing your call. Please try again later.');
    
    // Set headers to serve XML content
    res.setHeader('Content-Type', 'text/xml');
    
    // Send the error TwiML as the response
    return res.send(response.toString());
  }
};

// Handle call status requests
const handleCallStatus = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== CALL STATUS API START ===');
  console.log('Request method:', req.method);
  
  try {
    // Extract call SID from query parameters
    const { callSid } = req.query;

    if (!callSid || Array.isArray(callSid)) {
      return res.status(400).json({ error: 'Missing or invalid call SID' });
    }

    const twilioClient = getTwilioClient();

    // Get call details
    const call = await twilioClient.calls(callSid).fetch();
    
    // Get conference participants if it's a conference call
    const participants: CallParticipant[] = [];
    if (call.status === 'in-progress') {
      try {
        // Check if call is connected to a conference
        const conferences = await twilioClient.conferences.list({
          status: 'in-progress'
        });
        
        // Find the conference for this call
        const callConference = conferences.find(conf => {
          return conf.friendlyName && conf.friendlyName.includes(callSid);
        });
        
        if (callConference) {
          // Get participants
          const confParticipants = await twilioClient.conferences(callConference.sid)
            .participants
            .list();
            
          confParticipants.forEach(p => {
            participants.push({
              sid: p.callSid,
              status: p.status,
              muted: p.muted,
              hold: p.hold,
              dateCreated: p.dateCreated.toISOString()
            });
          });
        }
      } catch (error) {
        console.error('Error fetching conference participants:', error);
      }
    }

    // Get call log from database
    const { data: callLog } = await supabase
      .from('call_logs')
      .select('*')
      .eq('call_sid', callSid)
      .single();

    return res.status(200).json({
      success: true,
      callSid: call.sid,
      status: call.status,
      direction: call.direction,
      from: call.from,
      to: call.to,
      duration: call.duration,
      startTime: call.startTime,
      endTime: call.endTime,
      price: call.price,
      participants,
      recording: call.subresourceUris?.recordings 
        ? `https://api.twilio.com${call.subresourceUris.recordings}` 
        : null,
      callLog
    });
  } catch (error) {
    console.error('Error fetching call status:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch call status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== CALL STATUS API END ===');
  }
};

// Handle call status callback from Twilio
const handleStatusCallback = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== CALL STATUS CALLBACK API ===');
  console.log('Call status update received:', req.body);
  
  // Simply acknowledge receipt to Twilio
  res.status(200).send('OK');
  
  // Process status update
  try {
    const { CallSid, CallStatus } = req.body;
    
    if (CallSid && CallStatus) {
      // Update status in database
      await supabase
        .from('call_logs')
        .update({ 
          status: CallStatus.toLowerCase(),
          updated_at: new Date().toISOString(),
        })
        .eq('call_sid', CallSid);
    }
  } catch (error) {
    console.error('Error processing call status callback:', error);
  }
};

// Handle end call requests
const handleEndCall = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== END CALL API START ===');
  
  try {
    const { callSid, userId } = req.body;

    if (!callSid) {
      return res.status(400).json({ error: 'Missing required parameter: callSid' });
    }

    console.log('Attempting to end call:', callSid);

    // We're skipping user validation for now since we don't have admin privileges
    // If the user ID is valid, we'll still record it in the database

    const twilioClient = getTwilioClient();

    // End the call
    console.log('Sending end call request to Twilio...');
    await twilioClient.calls(callSid).update({
      status: 'completed'
    });

    console.log('Call ended successfully:', callSid);

    // Update call log in the database
    console.log('Updating call log in database...');
    const { error: updateError } = await supabase
      .from('call_logs')
      .update({ 
        status: 'completed',
        updated_at: new Date().toISOString(),
        ended_by_user: userId || null
      })
      .eq('call_sid', callSid);

    if (updateError) {
      console.error('Error updating call log:', updateError);
    } else {
      console.log('✅ Call log updated successfully');
    }

    return res.status(200).json({
      success: true,
      message: 'Call ended successfully'
    });
  } catch (error) {
    console.error('Error ending call:', error);
    return res.status(500).json({ 
      error: 'Failed to end call',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== END CALL API END ===');
  }
};

// Handle mute/unmute call
const handleMuteCall = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== MUTE CALL API START ===');
  
  try {
    const { callSid, muted } = req.body;

    if (!callSid) {
      return res.status(400).json({ error: 'Missing required parameter: callSid' });
    }

    console.log(`${muted ? 'Muting' : 'Unmuting'} call:`, callSid);

    const twilioClient = getTwilioClient();
    
    // Check if the call is connected to a conference
    const conferences = await twilioClient.conferences.list({
      status: 'in-progress'
    });
    
    let success = false;
    
    // Try to find the conference this call is part of
    for (const conf of conferences) {
      const participants = await twilioClient.conferences(conf.sid)
        .participants
        .list();
        
      const callParticipant = participants.find(p => p.callSid === callSid);
      
      if (callParticipant) {
        // Update the participant's mute status
        await twilioClient.conferences(conf.sid)
          .participants(callParticipant.callSid)
          .update({ muted });
          
        success = true;
        break;
      }
    }
    
    if (!success) {
      return res.status(404).json({ 
        error: 'Call not found or not in an active conference'
      });
    }
    
    return res.status(200).json({
      success: true,
      message: `Call ${muted ? 'muted' : 'unmuted'} successfully`
    });
  } catch (error) {
    console.error('Error muting/unmuting call:', error);
    return res.status(500).json({ 
      error: 'Failed to mute/unmute call',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== MUTE CALL API END ===');
  }
};

// Handle adding participant to call (conference)
const handleAddParticipant = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== ADD PARTICIPANT API START ===');
  
  try {
    const { callSid, participantNumber } = req.body;

    if (!callSid || !participantNumber) {
      return res.status(400).json({ 
        error: 'Missing required parameters: callSid and participantNumber are required'
      });
    }

    // Format phone number if needed
    let formattedNumber = participantNumber;
    if (!participantNumber.startsWith('+')) {
      formattedNumber = `+1${participantNumber.replace(/\D/g, '')}`;
    }

    console.log('Adding participant to call:', { callSid, number: formattedNumber });

    const twilioClient = getTwilioClient();
    
    // Check if the call is active
    const call = await twilioClient.calls(callSid).fetch();
    
    if (call.status !== 'in-progress') {
      return res.status(400).json({ 
        error: 'Call is not in progress'
      });
    }
    
    // Create a conference name based on the original call SID if it doesn't exist
    const conferenceName = `conf_${callSid}`;
    
    // Find if a conference already exists for this call
    const conferences = await twilioClient.conferences.list({
      friendlyName: conferenceName,
      status: 'in-progress'
    });
    
    let conferenceSid;
    
    if (conferences.length > 0) {
      // Use existing conference
      conferenceSid = conferences[0].sid;
    } else {
      // Create a new conference for the call
      // In this case, we need to move the original call to the conference
      // This requires a call to update original call with TwiML
      // [Implementation would depend on Twilio conference capabilities]
      return res.status(501).json({ 
        error: 'Creating new conferences not yet implemented'
      });
    }
    
    // Add the new participant to the conference
    const participant = await twilioClient.conferences(conferenceSid)
      .participants
      .create({
        from: call.from,
        to: formattedNumber
      });
    
    return res.status(200).json({
      success: true,
      participantSid: participant.callSid,
      conferenceSid
    });
  } catch (error) {
    console.error('Error adding participant to call:', error);
    return res.status(500).json({ 
      error: 'Failed to add participant',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== ADD PARTICIPANT API END ===');
  }
};

// Handle incoming calls webhook
const handleIncomingCall = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== INCOMING CALL WEBHOOK ===');
  console.log('Incoming call request:', req.body);
  
  try {
    const { From, To, CallSid } = req.body;
    
    // Create a new TwiML response
    const response = new twiml.VoiceResponse();
    
    // Define company interface to fix type issues
    interface CompanyData {
      id?: string;
      name?: string;
      user_id?: string;
    }
    
    let companyName = "our business";
    let companyId = null;
    let userId = null;
    
    // Find company information based on the number being called
    try {
      console.log(`Looking for company with Twilio number ${To}`);
      
      // First try to find company with direct query
      const { data: directCompanies, error: directError } = await supabase
        .from('companies')
        .select('id, name, user_id')
        .eq('twilio_phone_number', To)
        .eq('status', 'active')
        .limit(1);
      
      let company: CompanyData | null = directCompanies && directCompanies.length > 0 ? directCompanies[0] : null;
      
      // If not found with direct query, try using security definer function
      if (!company) {
        console.log('Company not found with direct query, trying security definer function...');
        try {
          // Try to find company by phone number using a security definer function
          const { data: companies } = await supabase
            .rpc('find_company_by_phone', { phone_number_param: To })
            .limit(1);
           
          if (companies && companies.length > 0) {
            company = companies[0];
            console.log(`Found company using security definer function:`, company?.name || 'Unknown');
          }
        } catch (functionError) {
          console.error('Error using security definer function:', functionError);
        }
      }
      
      // If still not found, try to get any active company
      if (!company) {
        console.log('Company not found by phone, trying to find any active company...');
        try {
          const { data: activeCompanies } = await supabase
            .rpc('find_active_companies')
            .limit(1);
          
          if (activeCompanies && activeCompanies.length > 0) {
            company = activeCompanies[0];
            console.log(`Using active company as fallback:`, company?.name || 'Unknown');
          }
        } catch (functionError) {
          console.error('Error finding active companies:', functionError);
        }
      }
      
      // Save company info for the message
      if (company && company.name) {
        companyName = company.name.trim();
        companyId = company.id;
        userId = company.user_id;
        console.log(`Found company for phone number ${To}:`, companyName);
      } else {
        console.error(`No company found for phone number ${To}`);
      }
    } catch (companyError) {
      console.error('Error finding company:', companyError);
    }
    
    // Client is calling the business - respond with a greeting
    response.say({
      voice: 'alice',
      language: 'en-US'
    }, `Thank you for calling ${companyName}. Please wait while we connect you to a representative.`);
    
    // Add a long pause to keep the call active while the app gets notified
    response.pause({ length: 30 });
    
    // If no one answers within the timeout period, give the caller options
    response.say({
      voice: 'alice',
      language: 'en-US'
    }, "We're sorry, but it looks like no one is available to take your call right now. Please leave a message after the tone, or call back later.");
    
    // Add option to leave a voicemail
    response.record({
      action: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/twilio/call-service?action=voicemail&CallSid=${CallSid}`,
      maxLength: 120,
      transcribe: true,
      transcribeCallback: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/twilio/call-service?action=transcription&CallSid=${CallSid}`
    });
    
    // Final goodbye message
    response.say({
      voice: 'alice',
      language: 'en-US'
    }, "Thank you for your message. We'll get back to you as soon as possible. Goodbye.");
    
    // Create call log in database so app can find it
    if (userId && companyId) {
      try {
        // Check if a call log already exists for this call ID
        const { data: existingLogs } = await supabase
          .from('call_logs')
          .select('id')
          .eq('call_sid', CallSid)
          .limit(1);
          
        if (existingLogs && existingLogs.length > 0) {
          console.log('Call log already exists for this call, updating status');
          
          // Update the existing call log
          await supabase
            .from('call_logs')
            .update({ 
              status: 'ringing', 
              direction: 'inbound',
              updated_at: new Date().toISOString()
            })
            .eq('call_sid', CallSid);
            
          console.log('Updated existing call log to ringing status');
        } else {
          // Record call in the database
          const { data: callLog, error: insertError } = await supabase
            .from('call_logs')
            .insert({
              call_sid: CallSid,
              from_number: From,
              to_number: To,
              user_id: userId,
              company_id: companyId,
              status: 'ringing',
              direction: 'inbound',
              created_at: new Date().toISOString()
            })
            .select();
            
          if (insertError) {
            console.error('Error recording call log:', insertError);
          } else {
            console.log('Created call log entry:', callLog);
          }
        }
      } catch (dbError) {
        console.error('Error recording incoming call to database:', dbError);
      }
    } else {
      console.error('No valid user_id or company_id to create call log');
    }
    
    // Set headers to serve XML content
    res.setHeader('Content-Type', 'text/xml');
    
    // Send the TwiML as the response
    return res.send(response.toString());
  } catch (error) {
    console.error('Error handling incoming call:', error);
    
    // In case of error, return a simple response
    const response = new twiml.VoiceResponse();
    response.say('We apologize, but there was an error processing your call. Please try again later.');
    
    // Set headers to serve XML content
    res.setHeader('Content-Type', 'text/xml');
    
    // Send the error TwiML as the response
    return res.send(response.toString());
  }
};

// Handle user input from incoming call
const handleUserInput = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== USER INPUT HANDLER ===');
  console.log('User input received:', req.body);
  
  try {
    const { Digits, CallSid, From, To } = req.body;
    const response = new twiml.VoiceResponse();
    
    // Get the CallSid from the query parameters if not in the body
    const callSid = CallSid || (req.query.CallSid as string);
    
    if (!callSid) {
      console.error('No CallSid provided');
      response.say('Sorry, there was an error processing your request.');
      res.setHeader('Content-Type', 'text/xml');
      return res.send(response.toString());
    }
    
    if (Digits === '1') {
      // User accepted the call
      response.say({
        voice: 'alice',
        language: 'en-US'
      }, 'Thank you. Connecting your call now.');
      
      // Update the call status in the database
      try {
        const { error } = await supabase
          .from('call_logs')
          .update({ 
            status: 'in-progress',
            updated_at: new Date().toISOString() 
          })
          .eq('call_sid', callSid);
          
        if (error) {
          console.error('Error updating call status:', error);
        } else {
          console.log(`Updated call log status to in-progress for ${callSid}`);
        }
        
        // Instead of dialing (which creates another call), just keep the current call active for 30 seconds
        // This way the app notification can show up and the user can accept it
        response.pause({ length: 30 });
        
        // After the pause, if no one answered in the app, let the caller know
        response.say({
          voice: 'alice', 
          language: 'en-US'
        }, 'We\'re sorry, but no one is available to take your call right now. Please try again later.');
        
        // Finally, hang up the call
        response.hangup();
        
      } catch (error) {
        console.error('Error in handleUserInput:', error);
      }
    } else {
      // User declined or pressed another key
      response.say({
        voice: 'alice',
        language: 'en-US'
      }, 'The call has been declined. Goodbye.');
      
      // Update the call status in the database
      try {
        const { error } = await supabase
          .from('call_logs')
          .update({ 
            status: 'completed',
            updated_at: new Date().toISOString()
          })
          .eq('call_sid', callSid);
          
        if (error) {
          console.error('Error updating call status:', error);
        } else {
          console.log(`Updated call log status to completed (rejected) for ${callSid}`);
        }
      } catch (error) {
        console.error('Error updating call status:', error);
      }
      
      // Hang up
      response.hangup();
    }
    
    // Set headers to serve XML content
    res.setHeader('Content-Type', 'text/xml');
    
    // Send the TwiML as the response
    return res.send(response.toString());
  } catch (error) {
    console.error('Error in handleUserInput:', error);
    
    // In case of error, return a simple response
    const response = new twiml.VoiceResponse();
    response.say('We apologize, but there was an error processing your request.');
    
    // Set headers to serve XML content
    res.setHeader('Content-Type', 'text/xml');
    
    // Send the error TwiML as the response
    return res.send(response.toString());
  }
};

// Handle dial status callbacks
const handleDialStatus = async (req: VercelRequest, res: VercelResponse) => {
  console.log('=== DIAL STATUS CALLBACK ===');
  console.log('Dial status callback received:', req.body);
  
  try {
    const { CallSid, DialCallStatus } = req.body;
    
    // Update call log based on dial status
    if (CallSid) {
      await supabase
        .from('call_logs')
        .update({ 
          status: DialCallStatus?.toLowerCase() || 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('call_sid', CallSid);
    }
    
    // Return empty TwiML response
    const response = new twiml.VoiceResponse();
    res.setHeader('Content-Type', 'text/xml');
    return res.send(response.toString());
  } catch (error) {
    console.error('Error in handleDialStatus:', error);
    
    // Return empty TwiML response
    const response = new twiml.VoiceResponse();
    res.setHeader('Content-Type', 'text/xml');
    return res.send(response.toString());
  }
};

// Main handler function
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(res);
  
  // Handle OPTIONS requests
  if (req.method === 'OPTIONS') {
    return handleOptions(res);
  }
  
  // Route the request based on the action parameter
  const action = req.query.action || '';
  const actionStr = Array.isArray(action) ? action[0] : action;
  
  switch (actionStr) {
    case 'voice-call':
      return handleVoiceCall(req, res);
    
    case 'twiml':
      return handleVoiceTwiml(req, res);
    
    case 'status':
      return handleCallStatus(req, res);
    
    case 'status-callback':
      return handleStatusCallback(req, res);
    
    case 'end-call':
      return handleEndCall(req, res);
    
    case 'mute-call':
      return handleMuteCall(req, res);
    
    case 'add-participant':
      return handleAddParticipant(req, res);
    
    case 'incoming-call':
      return handleIncomingCall(req, res);
    
    case 'handle-user-input':
      return handleUserInput(req, res);
    
    case 'dial-status':
      return handleDialStatus(req, res);
    
    default:
      // If no action specified, check the HTTP method and URL pattern
      const path = req.url?.split('?')[0]?.split('/').pop();
      
      if (req.method === 'POST' && !path?.includes('.')) {
        return handleVoiceCall(req, res);
      }
      
      return res.status(400).json({ 
        error: 'Invalid action', 
        message: 'Specify an action query parameter' 
      });
  }
} 