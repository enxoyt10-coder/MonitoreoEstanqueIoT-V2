/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TankProvider, useTank } from './context/TankContext';
import { AndroidFrame } from './components/AndroidFrame';
import { NavigationBottomBar } from './components/NavigationBottomBar';
import { JetpackComposeModal } from './components/JetpackComposeModal';
import { RuntimePermissionsDialog } from './components/RuntimePermissionsDialog';
import { IoTProtocolModal } from './components/IoTProtocolModal';
import { Esp32CodeModal } from './components/Esp32CodeModal';

// Screens
import { SplashScreen } from './screens/SplashScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { PumpControlScreen } from './screens/PumpControlScreen';
import { AlertsScreen } from './screens/AlertsScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ProfileScreen } from './screens/ProfileScreen';

const MainScreenRouter: React.FC = () => {
  const { currentScreen } = useTank();

  switch (currentScreen) {
    case 'splash':
      return <SplashScreen />;
    case 'dashboard':
      return <DashboardScreen />;
    case 'pump_control':
      return <PumpControlScreen />;
    case 'alerts':
      return <AlertsScreen />;
    case 'history':
      return <HistoryScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'profile':
      return <ProfileScreen />;
    default:
      return <DashboardScreen />;
  }
};

const AppContent: React.FC = () => {
  const { currentScreen } = useTank();
  const [jetpackModalOpen, setJetpackModalOpen] = useState(false);
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [protocolModalOpen, setProtocolModalOpen] = useState(false);
  const [esp32CodeModalOpen, setEsp32CodeModalOpen] = useState(false);

  return (
    <>
      <AndroidFrame
        onOpenJetpackModal={() => setJetpackModalOpen(true)}
        onOpenPermissionsModal={() => setPermissionsModalOpen(true)}
        onOpenProtocolModal={() => setProtocolModalOpen(true)}
        onOpenEsp32CodeModal={() => setEsp32CodeModalOpen(true)}
      >
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
          <MainScreenRouter />
        </div>
        <NavigationBottomBar />
      </AndroidFrame>

      {/* Developer Tool: Código ESP32 (Arduino IDE) Modal */}
      <Esp32CodeModal
        isOpen={esp32CodeModalOpen}
        onClose={() => setEsp32CodeModalOpen(false)}
      />

      {/* Kotlin Jetpack Compose Code Inspector Modal */}
      <JetpackComposeModal
        isOpen={jetpackModalOpen}
        onClose={() => setJetpackModalOpen(false)}
        initialScreen={currentScreen}
      />

      {/* Android Runtime Permissions Dialog */}
      <RuntimePermissionsDialog
        isOpen={permissionsModalOpen}
        onClose={() => setPermissionsModalOpen(false)}
      />

      {/* Technical Protocol & ISO 27400 Architecture Modal */}
      <IoTProtocolModal
        isOpen={protocolModalOpen}
        onClose={() => setProtocolModalOpen(false)}
      />
    </>
  );
};

export default function App() {
  return (
    <TankProvider>
      <AppContent />
    </TankProvider>
  );
}
