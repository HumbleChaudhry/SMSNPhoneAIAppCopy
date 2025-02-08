import { useEffect } from 'react';
import { useCompanyStore } from '../stores/CompanyStore';
import { supabase } from '../../lib/supabase';

export function useCompanyUpdates() {
  const { company, updateMetrics } = useCompanyStore();

  useEffect(() => {
    if (!company) return;

    // Subscribe to metrics changes
    const metricsSubscription = supabase
      .channel('company_metrics')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'company_metrics',
          filter: `company_id=eq.${company.id}`,
        },
        (payload) => {
          updateMetrics(payload.new);
        }
      )
      .subscribe();

    // Subscribe to activity feed
    const activitySubscription = supabase
      .channel('company_activity')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_log',
          filter: `company_id=eq.${company.id}`,
        },
        (payload) => {
          // Handle new activity
          console.log('New activity:', payload.new);
        }
      )
      .subscribe();

    // Subscribe to status changes
    const statusSubscription = supabase
      .channel('company_status')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'companies',
          filter: `id=eq.${company.id}`,
        },
        (payload) => {
          // Handle status changes
          console.log('Status change:', payload.new);
        }
      )
      .subscribe();

    return () => {
      metricsSubscription.unsubscribe();
      activitySubscription.unsubscribe();
      statusSubscription.unsubscribe();
    };
  }, [company?.id]);
} 