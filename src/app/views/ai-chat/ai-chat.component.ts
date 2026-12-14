import {
  Component,
  Input,
  ViewChild,
  ElementRef,
  AfterViewChecked,
  HostListener,
  OnDestroy,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { Subscription } from "rxjs";
import { AIManager } from "./ai-manager";
import { MarkdownPipe } from "../markdown.pipe";

interface ChatMessage {
  id: number;
  text?: string | null | undefined;
  isUser: boolean;
  rawData?: any; // store the full JSON from your API
}

export interface AiResponse {
  success?: boolean;
  question?: string;
  insights?: string; // Keep it as string only
  generatedSql?: string;
  rowCount?: number;
}

@Component({
  selector: "app-ai-chat",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MarkdownPipe,
  ],
  templateUrl: "./ai-chat.component.html",
  styleUrls: ["./ai-chat.component.scss"],
})
export class AiChatComponent implements AfterViewChecked, OnDestroy {
  @Input() contextData?: any; // optional: pass current invoices/filters etc.

  isOpen = false;
  isExpanded = false;
  messages: ChatMessage[] = [];
  userInput = "";
  isLoading = false;
  copiedId: number | null = null;

  // Starter questions shown until the first message is sent.
  // Edit these to match what your backend answers well.
  suggestions: string[] = [
    "Which invoices are overdue?",
    "What is the total outstanding balance?",
    "Top 5 clients by revenue",
    "Invoices raised this month",
  ];

  private messageId = 0;
  private shouldScroll = false;
  private activeRequest?: Subscription;
  // One id per chat. The server uses it to remember the last few questions.
  private conversationId = this.newConversationId();

  @ViewChild("messagesContainer") private messagesContainer!: ElementRef;
  @ViewChild("chatInput") private chatInput?: ElementRef<HTMLInputElement>;

  constructor(private aiManager: AIManager) {
    this.addWelcome();
  }

  /** Only the welcome message is on screen, so there is nothing to clear. */
  get canClear(): boolean {
    return this.messages.length > 1 || this.isLoading;
  }

  get showSuggestions(): boolean {
    return this.messages.length === 1 && !this.isLoading;
  }

  toggleChat() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      setTimeout(() => {
        this.scrollToBottom();
        this.chatInput?.nativeElement.focus();
      }, 100);
    }
  }

  closeChat() {
    this.isOpen = false;
  }

  toggleExpand() {
    this.isExpanded = !this.isExpanded;
    this.shouldScroll = true;
  }

  /** Esc collapses full screen first, then closes the chat. */
  @HostListener("document:keydown.escape")
  onEscape() {
    if (!this.isOpen) return;
    if (this.isExpanded) {
      this.isExpanded = false;
    } else {
      this.closeChat();
    }
  }

  /**
   * Clears the conversation and starts a new server-side conversation.
   * Any request still in flight is cancelled, so a late reply can't land
   * in the fresh chat.
   */
  clearChat() {
    this.activeRequest?.unsubscribe();
    this.activeRequest = undefined;
    this.isLoading = false;

    this.conversationId = this.newConversationId();
    this.messages = [];
    this.messageId = 0;
    this.userInput = "";
    this.copiedId = null;
    this.addWelcome();

    setTimeout(() => this.chatInput?.nativeElement.focus());
  }

  sendSuggestion(text: string) {
    this.userInput = text;
    this.sendMessage();
  }

  sendMessage() {
    const question = this.userInput.trim();
    if (!question || this.isLoading) return;

    this.addUserMessage(question);
    this.userInput = "";
    this.isLoading = true;

    this.activeRequest = this.aiManager
      .askGemini(question, this.conversationId)
      .subscribe({
        next: (response) => {
          this.finishRequest();
          this.addAiMessage(response);
        },
        error: (error) => {
          this.finishRequest();
          this.addAiMessage({
            success: false,
            insights:
              error?.message ||
              "Sorry, I couldn't generate a response. Please try again.",
          });
        },
      });
  }

  async copyMessage(msg: ChatMessage) {
    if (!msg.text) return;
    try {
      // navigator.clipboard only exists on https / localhost
      await navigator.clipboard.writeText(msg.text);
      this.copiedId = msg.id;
      setTimeout(() => {
        if (this.copiedId === msg.id) this.copiedId = null;
      }, 1500);
    } catch {
      // clipboard blocked: nothing useful to do
    }
  }

  private finishRequest() {
    this.isLoading = false;
    this.activeRequest = undefined;
    this.shouldScroll = true;
  }

  private newConversationId(): string {
    return typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  }

  private addWelcome() {
    this.messages.push({
      id: this.messageId++,
      text: "Hello! I can help you analyze invoices. What would you like to know?",
      isUser: false,
    });
  }

  private addUserMessage(text: string) {
    this.messages.push({
      id: this.messageId++,
      text: text,
      isUser: true,
    });
    this.shouldScroll = true;
  }

  private addAiMessage(apiResponse?: AiResponse) {
    let content = "Sorry, I couldn't generate a response. Please try again.";

    if (apiResponse?.insights) {
      content = apiResponse.insights;
    } else if (apiResponse?.question) {
      content = `**Question:** ${apiResponse.question}`;
    }

    this.messages.push({
      id: this.messageId++,
      text: content,
      isUser: false,
      rawData: apiResponse,
    });
    this.shouldScroll = true;
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }

  // Scroll only when something new was added. Scrolling on every check
  // would stop people from scrolling up to read earlier answers.
  ngAfterViewChecked() {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  ngOnDestroy() {
    this.activeRequest?.unsubscribe();
  }
}
