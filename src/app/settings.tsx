import { movingScreen } from '@/features/navigation/screen-motion';
import { SettingsScreen } from '@/features/profile/settings-screen';

export default movingScreen(SettingsScreen, 'activity');
