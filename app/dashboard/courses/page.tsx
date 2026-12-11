import { redirect } from "next/navigation";

export default function DashboardCoursesRedirect() {
  redirect("/dashboard#courses");
}
