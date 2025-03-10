import { useSettingsStore, AIKnowledge } from '../../../src/stores/SettingsStore';

export default function AIKnowledgeScreen() {
  const { settings, updateAIKnowledge } = useSettingsStore();
  const [knowledge, setKnowledge] = useState<AIKnowledge | null>(null);
  
  // Load knowledge from settings store
  useEffect(() => {
    const loadKnowledge = async () => {
      try {
        if (!settings) {
          await useSettingsStore.getState().fetchSettings();
        }
        
        const storeSettings = useSettingsStore.getState().settings;
        if (storeSettings?.ai_knowledge) {
          setKnowledge(storeSettings.ai_knowledge);
        }
      } catch (err) {
        console.error('Error loading AI knowledge:', err);
      }
    };
    
    loadKnowledge();
  }, []);

  // Save handler
  const handleSave = async () => {
    if (!knowledge) return;
    
    try {
      await updateAIKnowledge(knowledge);
      // Show success message or navigate back
    } catch (err) {
      console.error('Error saving AI knowledge:', err);
      // Show error message
    }
  };

  // Rest of the component...
} 