"use server"

import { auth } from "@clerk/nextjs/server"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { ActionState } from "@/types/server-action-types"

export async function uploadFileStorage(
  bucket: string,
  file: File
): Promise<ActionState<{ path: string }>> {
  try {
    // Get the authenticated user's ID from Clerk (await the auth call)
    const { userId } = await auth()
    if (!userId) {
      throw new Error("Unauthorized: No user found")
    }
    // Create a unique filename using the user ID, current timestamp, and the original file name.
    const timestamp = Date.now()
    const filePath = `${userId}/${timestamp}-${file.name}`

    // Create a Supabase client instance.
    const supabase = createClientComponentClient()

    // Upload the file using Supabase Storage.
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        upsert: false,
        contentType: file.type,
      })

    if (error) {
      throw error
    }

    return {
      isSuccess: true,
      message: "File uploaded successfully",
      data: { path: data.path},
    }
  } catch (error: any) {
    console.error("Error uploading file:", error)
    return { isSuccess: false, message: "File upload failed" }
  }
}