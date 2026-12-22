import { ProfileForm } from "@/features/profile/components/ProfileForm";
import type { ProfileData } from "@/features/profile/validation";

const MOCK_PROFILE: ProfileData = {
  username: "nguyenvana_bid",
  fullName: "Nguyễn Văn A",
  email: "nguyenvana@example.com",
  dateOfBirth: "1990-05-15",
  idCard: "079090012345",
  phone: "0909123456",
  address: "123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
  memberSince: "2023",
};

export default function ProfilePage() {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <ProfileForm initialData={MOCK_PROFILE} />
    </main>
  );
}