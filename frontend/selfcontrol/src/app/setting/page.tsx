import { Zen_Kaku_Gothic_New } from "next/font/google";
import SettingsScreen from "./SettingsScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function SettingPage() {
  return (
    <div className={zenKakuGothicNew.className}>
      <SettingsScreen />
    </div>
  );
}
