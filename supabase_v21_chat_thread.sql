-- WishCraft v21: Enable 2-Way Threaded Chat inside every Support Ticket
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS messages JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS admin_unread BOOLEAN DEFAULT true;

-- Allow users & creators to append replies to their own support tickets
DROP POLICY IF EXISTS "Users can update own support tickets" ON public.support_tickets;
CREATE POLICY "Users can update own support tickets"
  ON public.support_tickets
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Backfill existing tickets into the messages array so old chats show seamlessly
UPDATE public.support_tickets
SET messages = (
  CASE
    WHEN admin_reply IS NOT NULL AND admin_reply <> '' THEN
      jsonb_build_array(
        jsonb_build_object('sender', 'user', 'text', message, 'at', created_at),
        jsonb_build_object('sender', 'admin', 'text', admin_reply, 'at', COALESCE(replied_at, now()))
      )
    ELSE
      jsonb_build_array(
        jsonb_build_object('sender', 'user', 'text', message, 'at', created_at)
      )
  END
)
WHERE messages IS NULL OR jsonb_array_length(messages) = 0;

NOTIFY pgrst, 'reload schema';
