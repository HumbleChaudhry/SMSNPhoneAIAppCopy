import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  modal: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
  },
  colorSwatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    margin: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectedSwatch: {
    borderWidth: 3,
    borderColor: '#007AFF',
  },
});

export default {}; 