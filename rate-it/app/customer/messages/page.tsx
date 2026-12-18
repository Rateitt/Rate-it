import { redirect } from "next/navigation";

export default function CustomerMessagesRedirect() {
  redirect("/customer/saved/messages");
}