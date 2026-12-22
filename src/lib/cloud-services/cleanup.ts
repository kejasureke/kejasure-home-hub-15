// Explicit application-owned data only. Financial records are retained separately.
export async function removeAccountData(admin: any, uid: string, phone?: string) {
  const checked = async (query: any) => {
    const result = await query;
    if (result.error) throw new Error("Account data removal failed");
    return result.data ?? [];
  };
  const listings = await checked(admin.from("listings").select("id").eq("owner_id", uid));
  const conversations = await checked(admin.from("conversations").select("id").or(`participant_a.eq.${uid},participant_b.eq.${uid}`));
  const messages = await checked(admin.from("messages").select("attachment_url").eq("sender_id", uid));
  // Remove actual bytes through Storage, never by deleting storage metadata rows.
  const removeFolder = async (bucket: string, folder: string): Promise<void> => {
    while (true) {
      const files = await checked(admin.storage.from(bucket).list(folder, { limit: 100, offset: 0 }));
      if (!files.length) return;
      const paths: string[] = [];
      for (const file of files) {
        const path = `${folder}/${file.name}`;
        if (file.id) paths.push(path);
        else await removeFolder(bucket, path);
      }
      if (paths.length) await checked(admin.storage.from(bucket).remove(paths));
      if (files.length < 100) return;
    }
  };
  const { data: buckets, error: bucketError } = await admin.storage.listBuckets();
  if (bucketError) throw new Error("Could not check account uploads");
  for (const bucket of buckets ?? []) {
    if (["avatars", "listing-media", "kyc-docs", "chat-attachments"].includes(bucket.id)) await removeFolder(bucket.id, uid);
  }
  for (const message of messages) {
    if (!message.attachment_url) continue;
    try {
      const url = new URL(message.attachment_url);
      const match = url.pathname.match(/^\/storage\/v1\/object\/(?:public|sign)\/chat-attachments\/(.+)$/);
      if (match?.[1]) await checked(admin.storage.from("chat-attachments").remove([decodeURIComponent(match[1])]));
    } catch (error) {
      if (error instanceof Error && error.message === "Account data removal failed") throw error;
    }
  }
  const listingIds = listings.map((row: any) => row.id);
  if (listingIds.length) {
    for (const table of ["listing_images", "listing_videos", "listing_verifications", "listing_image_checks", "price_history", "saved_listings", "recently_viewed", "price_alerts", "store_boost_intents"]) {
      await checked(admin.from(table).delete().in("listing_id", listingIds));
    }
  }
  const conversationIds = conversations.map((row: any) => row.id);
  if (conversationIds.length) await checked(admin.from("messages").delete().in("conversation_id", conversationIds));
  await checked(admin.from("messages").delete().eq("sender_id", uid));
  await checked(admin.from("conversations").delete().or(`participant_a.eq.${uid},participant_b.eq.${uid}`));
  const bookings = await checked(admin.from("bookings").select("id").or(`guest_id.eq.${uid},host_id.eq.${uid}`));
  const bookingIds = bookings.map((row: any) => row.id);
  if (bookingIds.length) {
    await checked(admin.from("booking_events").delete().in("booking_id", bookingIds));
    await checked(admin.from("disputes").delete().in("booking_id", bookingIds));
  }
  await checked(admin.from("bookings").delete().or(`guest_id.eq.${uid},host_id.eq.${uid}`));
  for (const [table, column] of [
    ["reports", "reporter_id"], ["reviews", "reviewer_id"], ["review_helpful", "user_id"],
    ["saved_listings", "user_id"], ["recently_viewed", "user_id"], ["saved_searches", "user_id"],
    ["price_alerts", "user_id"], ["listing_alerts", "user_id"], ["device_links", "user_id"],
    ["notifications", "user_id"], ["kyc_submissions", "user_id"], ["listing_image_checks", "user_id"],
    ["request_attempts", "user_id"], ["store_boost_intents", "user_id"], ["user_blocks", "blocker_id"],
    ["user_blocks", "blocked_id"], ["user_roles", "user_id"],
  ]) await checked(admin.from(table).delete().eq(column, uid));
  await checked(admin.from("listings").delete().eq("owner_id", uid));
  if (phone) {
    for (const table of ["otp_codes", "otp_attempts", "otp_verify_attempts", "sms_delivery_reports"]) await checked(admin.from(table).delete().eq("phone", phone));
  }
  await checked(admin.from("profiles").delete().eq("id", uid));
}