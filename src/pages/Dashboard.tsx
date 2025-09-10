import React from 'react';
import { SubscriptionStatus } from '../components/subscription/SubscriptionStatus';
import { Button } from '../components/ui/button';
import { signOut } from '../lib/auth';

interface DashboardProps {
  user: any;
  onSignOut: () => void;
}

export function DashboardPage({ user, onSignOut }: DashboardProps) {
  const handleSignOut = async () => {
    try {
      await signOut();
      onSignOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user?.email}</p>
            </div>
            <Button variant="outline" onClick={handleSignOut}>
              Sign Out
            </Button>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="grid gap-6">
            <SubscriptionStatus />
            
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Children Growth Tracking
                </h3>
                <div className="mt-2 max-w-xl text-sm text-gray-500">
                  <p>
                    Track your children's growth, get AI-powered recommendations, and receive personalized insights.
                  </p>
                </div>
                <div className="mt-5">
                  <Button>
                    Add Child
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}