"use client";

import { Suspense, useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { Send, MessageSquare, ArrowLeft, Calendar } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Message, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

interface Conversation {
  userId: string;
  profile: Profile;
  lastMessage: Message;
  unreadCount: number;
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <div className="text-center">
            <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
            <p className="mt-3 text-sm text-muted-foreground">Loading messages...</p>
          </div>
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}

function MessagesContent() {
  const searchParams = useSearchParams();
  const preselectedUser = searchParams.get("user");

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(
    preselectedUser
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(!!preselectedUser);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadConversations = useCallback(async (userId: string) => {
    const supabase = createClient();

    // Get all messages involving current user
    const { data: allMessages } = await supabase
      .from("messages")
      .select("*, sender:profiles!messages_sender_id_fkey(*), receiver:profiles!messages_receiver_id_fkey(*)")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order("created_at", { ascending: false });

    if (!allMessages) return;

    // Group by other user
    const convMap = new Map<string, Conversation>();
    for (const msg of allMessages as (Message & { sender: Profile; receiver: Profile })[]) {
      const otherUserId =
        msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
      const otherProfile =
        msg.sender_id === userId ? msg.receiver : msg.sender;

      if (!convMap.has(otherUserId)) {
        const unread =
          (allMessages as Message[]).filter(
            (m) =>
              m.sender_id === otherUserId &&
              m.receiver_id === userId &&
              !m.read_at
          ).length;

        convMap.set(otherUserId, {
          userId: otherUserId,
          profile: otherProfile,
          lastMessage: msg as Message,
          unreadCount: unread,
        });
      }
    }

    setConversations(Array.from(convMap.values()));
  }, []);

  useEffect(() => {
    async function init() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      setCurrentUserId(user.id);
      await loadConversations(user.id);

      // If preselected user, load that profile
      if (preselectedUser) {
        setSelectedUserId(preselectedUser);
        setMobileShowThread(true);
      }

      setLoading(false);

      // Set up realtime subscription
      const channel = supabase
        .channel("messages-realtime")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `receiver_id=eq.${user.id}`,
          },
          () => {
            loadConversations(user.id);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }

    init();
  }, [preselectedUser, loadConversations]);

  // Load messages when selecting a conversation
  useEffect(() => {
    if (!selectedUserId || !currentUserId) return;

    async function loadMessages() {
      const supabase = createClient();
      const { data } = await supabase
        .from("messages")
        .select("*, sender:profiles!messages_sender_id_fkey(*)")
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${selectedUserId}),and(sender_id.eq.${selectedUserId},receiver_id.eq.${currentUserId})`
        )
        .order("created_at", { ascending: true });

      setMessages((data || []) as (Message & { sender: Profile })[]);

      // Mark as read
      await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("sender_id", selectedUserId)
        .eq("receiver_id", currentUserId!)
        .is("read_at", null);

      // Refresh conversations to clear unread
      loadConversations(currentUserId!);
    }

    loadMessages();

    // Realtime for this thread
    const supabase = createClient();
    const channel = supabase
      .channel(`thread-${selectedUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const newMsg = payload.new as Message;
          if (
            (newMsg.sender_id === selectedUserId &&
              newMsg.receiver_id === currentUserId) ||
            (newMsg.sender_id === currentUserId &&
              newMsg.receiver_id === selectedUserId)
          ) {
            setMessages((prev) => [...prev, newMsg]);
            // Mark as read if we are the receiver
            if (newMsg.receiver_id === currentUserId) {
              supabase
                .from("messages")
                .update({ read_at: new Date().toISOString() })
                .eq("id", newMsg.id);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedUserId, currentUserId, loadConversations]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUserId || !currentUserId) return;
    setSending(true);

    const supabase = createClient();
    await supabase.from("messages").insert({
      sender_id: currentUserId,
      receiver_id: selectedUserId,
      content: newMessage.trim(),
    });

    setNewMessage("");
    setSending(false);
    await loadConversations(currentUserId);
  };

  const selectedConversation = conversations.find(
    (c) => c.userId === selectedUserId
  );

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading messages...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] lg:h-screen">
      {/* Conversation List */}
      <div
        className={cn(
          "flex w-full flex-col border-r lg:w-80",
          mobileShowThread ? "hidden lg:flex" : "flex"
        )}
      >
        <div className="border-b px-4 py-3">
          <h1 className="text-lg font-semibold">Messages</h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center px-4">
              <MessageSquare className="mb-3 size-10 text-muted-foreground/30" />
              <p className="text-sm font-medium text-muted-foreground">
                No conversations yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground/70">
                Messages with ODs will appear here.
              </p>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.userId}
                onClick={() => {
                  setSelectedUserId(conv.userId);
                  setMobileShowThread(true);
                }}
                className={cn(
                  "flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-muted/50",
                  selectedUserId === conv.userId && "bg-teal-50/50 dark:bg-teal-950/20"
                )}
              >
                <Avatar>
                  {conv.profile.avatar_url && (
                    <AvatarImage src={conv.profile.avatar_url} />
                  )}
                  <AvatarFallback>
                    {conv.profile.full_name
                      ?.split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-sm font-medium">
                      {conv.profile.full_name}
                    </p>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {format(new Date(conv.lastMessage.created_at), "MMM d")}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground mt-0.5">
                    {conv.lastMessage.sender_id === currentUserId
                      ? "You: "
                      : ""}
                    {conv.lastMessage.content}
                  </p>
                </div>
                {conv.unreadCount > 0 && (
                  <Badge className="size-5 shrink-0 items-center justify-center rounded-full bg-teal-600 p-0 text-[10px]">
                    {conv.unreadCount}
                  </Badge>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Message Thread */}
      <div
        className={cn(
          "flex flex-1 flex-col",
          !mobileShowThread ? "hidden lg:flex" : "flex"
        )}
      >
        {!selectedUserId ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <MessageSquare className="mb-3 size-12 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground">
              Select a conversation to start messaging
            </p>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="flex items-center gap-3 border-b px-4 py-3">
              <Button
                variant="ghost"
                size="icon-sm"
                className="lg:hidden"
                onClick={() => setMobileShowThread(false)}
              >
                <ArrowLeft className="size-4" />
              </Button>
              {selectedConversation && (
                <div className="flex items-center gap-2">
                  <Avatar size="sm">
                    {selectedConversation.profile.avatar_url && (
                      <AvatarImage
                        src={selectedConversation.profile.avatar_url}
                      />
                    )}
                    <AvatarFallback className="text-[10px]">
                      {selectedConversation.profile.full_name
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-sm font-medium">
                    {selectedConversation.profile.full_name}
                  </p>
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg) => {
                const isOwn = msg.sender_id === currentUserId;
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex",
                      isOwn ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm",
                        isOwn
                          ? "bg-teal-600 text-white rounded-br-md"
                          : "bg-muted rounded-bl-md"
                      )}
                    >
                      <p>{msg.content}</p>
                      <p
                        className={cn(
                          "mt-1 text-[10px]",
                          isOwn
                            ? "text-teal-100"
                            : "text-muted-foreground/60"
                        )}
                      >
                        {format(new Date(msg.created_at), "h:mm a")}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Send Form */}
            <div className="border-t p-3">
              <form onSubmit={handleSend} className="flex items-center gap-2">
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1"
                  disabled={sending}
                />
                <Button
                  type="submit"
                  size="icon"
                  className="bg-teal-600 hover:bg-teal-700"
                  disabled={!newMessage.trim() || sending}
                >
                  <Send className="size-4" />
                </Button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
