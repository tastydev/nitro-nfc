import { Platform } from 'nitro-ui-core'
import { createBottomTabNavigator, createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { NfcDemoProvider } from './demo/NfcDemoProvider'
import type { ScanRoutes, TabRoutes } from './navigation'
import { ActivityScreen } from './screens/ActivityScreen'
import { LabScreen } from './screens/LabScreen'
import { ReaderOptionsScreen } from './screens/ReaderOptionsScreen'
import { ScanScreen } from './screens/ScanScreen'
import { TagInspectorScreen } from './screens/TagInspectorScreen'
import { WriteScreen } from './screens/WriteScreen'
import { ApiLensProvider } from './ui/ApiLens'
import { icons } from './ui/Icon'

const Tab = createBottomTabNavigator<TabRoutes>()
const ScanStack = createStackNavigator<ScanRoutes>()

/** Scanning, with the tag inspector pushed on top and the reader options as a sheet. */
function ScanTab() {
  return (
    <ScanStack.Navigator screenOptions={{ headerShown: false }}>
      <ScanStack.Screen name="Scan" component={ScanScreen} />
      <ScanStack.Screen name="TagInspector" component={TagInspectorScreen} options={{ title: 'Tag' }} />
      <ScanStack.Screen
        name="ReaderOptions"
        component={ReaderOptionsScreen}
        // A page sheet on iOS and a bottom sheet on Android, which opens at full height here.
        options={{
          title: 'Reader options',
          presentation: 'modal',
          sheetGrabberVisible: true,
          sheetInitialDetentIndex: 'last',
        }}
      />
    </ScanStack.Navigator>
  )
}

export function App() {
  return (
    <ApiLensProvider>
      <NfcDemoProvider>
        <NavigationContainer>
          <Tab.Navigator>
            <Tab.Screen
              name="ScanTab"
              component={ScanTab}
              options={{
                title: 'Scan',
                tabBarIcon: Platform.select({ ios: { sfSymbol: 'wave.3.right' }, android: icons.scan }),
              }}
            />
            <Tab.Screen
              name="Write"
              component={WriteScreen}
              options={{
                tabBarIcon: Platform.select({ ios: { sfSymbol: 'square.and.pencil' }, android: icons.write }),
              }}
            />
            <Tab.Screen
              name="Lab"
              component={LabScreen}
              options={{ tabBarIcon: Platform.select({ ios: { sfSymbol: 'flask' }, android: icons.lab }) }}
            />
            <Tab.Screen
              name="Activity"
              component={ActivityScreen}
              options={{
                tabBarIcon: Platform.select({ ios: { sfSymbol: 'waveform.path.ecg' }, android: icons.activity }),
              }}
            />
          </Tab.Navigator>
        </NavigationContainer>
      </NfcDemoProvider>
    </ApiLensProvider>
  )
}
