import React, { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { View, StyleSheet, TextInput as RNTextInput } from 'react-native';
import { Text, Button, TextInput, Menu, Portal, Modal } from 'react-native-paper';
import { appColors } from '../../src/theme';

// Define roles with their permissions
type RoleType = 'owner' | 'admin' | 'manager' | 'member';

type RoleInfo = {
  label: string;
  canInvite: boolean;
  canManageRoles: boolean;
  canDeleteCompany: boolean;
  description: string;
};

const ROLES: Record<RoleType, RoleInfo> = {
  owner: {
    label: 'Owner',
    canInvite: true,
    canManageRoles: true,
    canDeleteCompany: true,
    description: 'Full access to all features and company settings'
  },
  admin: {
    label: 'Admin',
    canInvite: true,
    canManageRoles: true,
    canDeleteCompany: false,
    description: 'Can manage team members and access most settings'
  },
  manager: {
    label: 'Manager',
    canInvite: true,
    canManageRoles: false,
    canDeleteCompany: false,
    description: 'Can invite members and manage daily operations'
  },
  member: {
    label: 'Member',
    canInvite: false,
    canManageRoles: false,
    canDeleteCompany: false,
    description: 'Basic access to messaging and clients'
  }
};

// Create a truly isolated input component
const IsolatedTextInput = forwardRef((props: any, ref) => {
  const [value, setValue] = useState('');
  const internalRef = useRef<any>(null);
  
  useImperativeHandle(ref, () => ({
    getValue: () => value,
    setValue: (newValue: string) => setValue(newValue),
    focus: () => internalRef.current?.focus(),
    clear: () => setValue('')
  }));
  
  return (
    <TextInput
      {...props}
      ref={internalRef}
      value={value}
      onChangeText={setValue}
    />
  );
});

interface InviteFormProps {
  visible: boolean;
  onDismiss: () => void;
  onSubmit: (email: string, name: string, role: RoleType) => void;
  loading: boolean;
}

function InviteForm({ visible, onDismiss, onSubmit, loading }: InviteFormProps) {
  // Use refs to access the input values without causing re-renders
  const emailInputRef = useRef<any>(null);
  const nameInputRef = useRef<any>(null);
  
  const [role, setRole] = useState<RoleType>('member');
  const [roleMenuVisible, setRoleMenuVisible] = useState(false);

  const handleSubmit = () => {
    const email = emailInputRef.current?.getValue() || '';
    const name = nameInputRef.current?.getValue() || '';
    
    if (!email.trim()) {
      return; // Don't submit if email is empty
    }
    
    onSubmit(email, name, role);
  };

  const handleDismiss = () => {
    // Reset form when dismissed
    emailInputRef.current?.clear();
    nameInputRef.current?.clear();
    setRole('member');
    onDismiss();
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={handleDismiss}
        contentContainerStyle={styles.modalContainer}
      >
        <Text variant="titleLarge" style={styles.modalTitle}>Invite Team Member</Text>
        
        <IsolatedTextInput
          ref={emailInputRef}
          label="Email"
          style={styles.input}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        
        <IsolatedTextInput
          ref={nameInputRef}
          label="Name (optional)"
          style={styles.input}
          mode="outlined"
        />
        
        <Menu
          visible={roleMenuVisible}
          onDismiss={() => setRoleMenuVisible(false)}
          anchor={
            <Button 
              onPress={() => setRoleMenuVisible(true)} 
              mode="outlined"
              style={styles.roleButton}
            >
              Role: {ROLES[role].label}
            </Button>
          }
        >
          {Object.entries(ROLES)
            .filter(([key]) => key !== 'owner') // Exclude 'owner' from selectable options
            .map(([key, value]) => (
              <Menu.Item
                key={key}
                onPress={() => {
                  setRole(key as RoleType);
                  setRoleMenuVisible(false);
                }}
                title={value.label}
              />
            ))}
        </Menu>
        
        <View style={styles.modalActions}>
          <Button 
            onPress={handleDismiss} 
            style={styles.modalButton}
          >
            Cancel
          </Button>
          <Button 
            mode="contained" 
            onPress={handleSubmit} 
            loading={loading}
            disabled={loading}
            style={[styles.modalButton, { backgroundColor: appColors.primary }]}
          >
            Send Invitation
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
  modalTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    marginBottom: 16,
  },
  roleButton: {
    marginBottom: 24,
    borderColor: '#8F0B0B',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    margin: 4,
  },
});

export default InviteForm;
export { ROLES, type RoleType, type RoleInfo }; 