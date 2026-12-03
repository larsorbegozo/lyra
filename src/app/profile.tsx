import { SlidesAway } from '@/features/navigation/slides-away';
import { ProfileScreen } from '@/features/profile/profile-screen';

export default function ProfileRoute() {
  return (
    <SlidesAway>
      <ProfileScreen />
    </SlidesAway>
  );
}
