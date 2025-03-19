export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Privacy at ClientComm</h1>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-xl mb-8">
              Your conversations stay between you. End-to-end encryption ensures only you and the person you're talking to can read or listen to what's sent. Not even ClientComm can read them.
            </p>
            
            <h2 className="text-2xl font-semibold mt-12 mb-4">End-to-end encryption</h2>
            <p>
              End-to-end encryption ensures only you and the person you're messaging can read or listen to what is sent, and nobody in between, not even ClientComm. Your messages are secured with a lock, and only the recipient has the special key needed to unlock and read them.
            </p>
            
            <h2 className="text-2xl font-semibold mt-12 mb-4">Your personal information</h2>
            <p>
              ClientComm does not share your personal information with anyone. Your phone number, profile name and photo, status, about, and messages are not shared with third parties.
            </p>
            
            <h2 className="text-2xl font-semibold mt-12 mb-4">Group privacy</h2>
            <p>
              Group conversations are also end-to-end encrypted. While group members and people they add can see messages, no one else can, not even ClientComm.
            </p>
            
            <h2 className="text-2xl font-semibold mt-12 mb-4">Live location</h2>
            <p>
              When you share your location, it's end-to-end encrypted, meaning no one can see your location except the people you share it with.
            </p>
            
            <h2 className="text-2xl font-semibold mt-12 mb-4">Status</h2>
            <p>
              Your status updates are end-to-end encrypted, so only the contacts you choose can see them.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}