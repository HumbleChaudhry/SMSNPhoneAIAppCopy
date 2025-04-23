'use client';

import { 
  MessageSquare, 
  Users, 
  Phone, 
  Building2, 
  Brain, 
  Calendar, 
  Zap, 
  Bell 
} from 'lucide-react';

export function MessageIcon({ size = 24, ...props }) {
  return <MessageSquare size={size} {...props} />;
}

export function ClientsIcon({ size = 24, ...props }) {
  return <Users size={size} {...props} />;
}

export function PhoneIcon({ size = 24, ...props }) {
  return <Phone size={size} {...props} />;
}

export function CompaniesIcon({ size = 24, ...props }) {
  return <Building2 size={size} {...props} />;
}

export function AIIcon({ size = 24, ...props }) {
  return <Brain size={size} {...props} />;
}

export function ScheduleIcon({ size = 24, ...props }) {
  return <Calendar size={size} {...props} />;
}

export function AutomationIcon({ size = 24, ...props }) {
  return <Zap size={size} {...props} />;
}

export function ReminderIcon({ size = 24, ...props }) {
  return <Bell size={size} {...props} />;
}
