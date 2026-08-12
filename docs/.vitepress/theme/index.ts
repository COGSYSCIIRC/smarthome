import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import './custom.css';

import DeviceParameters from './components/DeviceParameters.vue';
import CapabilityTable from './components/CapabilityTable.vue';
import PairingChecklist from './components/PairingChecklist.vue';
import AcceptanceChecklist from './components/AcceptanceChecklist.vue';
import EnvironmentBindings from './components/EnvironmentBindings.vue';
import SystemStatus from './components/SystemStatus.vue';
import DriftStatus from './components/DriftStatus.vue';
import ReleaseInfo from './components/ReleaseInfo.vue';
import ScenarioRunner from './components/ScenarioRunner.vue';
import FloorPlan3D from './components/FloorPlan3D.vue';
import FloorPlanSVG from './components/FloorPlanSVG.vue';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('DeviceParameters', DeviceParameters);
    app.component('CapabilityTable', CapabilityTable);
    app.component('PairingChecklist', PairingChecklist);
    app.component('AcceptanceChecklist', AcceptanceChecklist);
    app.component('EnvironmentBindings', EnvironmentBindings);
    app.component('SystemStatus', SystemStatus);
    app.component('DriftStatus', DriftStatus);
    app.component('ReleaseInfo', ReleaseInfo);
    app.component('ScenarioRunner', ScenarioRunner);
    app.component('FloorPlan3D', FloorPlan3D);
    app.component('FloorPlanSVG', FloorPlanSVG);
  },
} satisfies Theme;
