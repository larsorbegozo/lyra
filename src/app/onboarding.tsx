import { movingScreen } from '@/features/navigation/screen-motion';
import { OnboardingScreen } from '@/features/onboarding/onboarding-screen';

export default movingScreen(OnboardingScreen, 'activity');
