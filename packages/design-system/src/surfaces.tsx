import { scrollBehindOverlay, useOverlayMove } from "./interaction";
import { Action, HelpTip, OverlayActions, statusTone, statusIcons, Disclosure } from "./primitives";
import * as React from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Checkbox } from "./ui/checkbox";
import { Switch } from "./ui/switch";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Search,
  X,
} from "lucide-react";
import { setPendingFocusOrigin, usePortalContainer } from "./portal";
import { Button } from "./ui/button";
import { cn } from "./ui/cn";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./ui/accordion";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "./ui/alert";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "./ui/button-group";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./ui/hover-card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "./ui/input-group";
import { Kbd, KbdGroup } from "./ui/kbd";
import { Label } from "./ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "./ui/pagination";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "./ui/popover";
import { ScrollArea, ScrollBar } from "./ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Separator } from "./ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import { Slider } from "./ui/slider";
import {
  Toaster as BaseToaster,
  toast,
  createToastManager,
  useToastManager,
} from "./ui/toast";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import {
  TooltipProvider,
} from "./ui/tooltip";

export type NoticeTone = "default" | "info" | "ok" | "review" | "critical";

export function Notice({
  tone = "default",
  title,
  children,
  action,
  className,
  role,
  quiet = false,
}: {
  quiet?: boolean;
  tone?: NoticeTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  role?: "alert" | "status" | "note";
}) {
  const severity = statusTone(tone);
  const announcement = role ?? (severity === "critical" ? "alert" : "status");
  if (quiet) {
    const colour = {
      default: "muted", info: "accent", ok: "ok", review: "warn", critical: "bad",
    }[tone];
    return (
      <div role={announcement} className={cn("m-quiet-banner", className)} data-severity={severity} data-tone={colour}>
        <div className="m-quiet-banner-copy">
          <span className="m-ops-dot" data-severity={severity} data-tone={colour} aria-hidden="true" />
          <div className="m-min-width-0">
            {title && <div className="m-quiet-banner-label">{title}</div>}
            {children && <div className="m-quiet-banner-detail">{children}</div>}
          </div>
        </div>
        {action && <div className="m-quiet-banner-action">{action}</div>}
      </div>
    );
  }
  const Icon = statusIcons[severity];
  return (
    <Alert
      data-severity={severity}
      variant={severity === "critical" ? "destructive" : "default"}
      role={announcement}
      className={cn("m-notice", "m-tone-" + tone, className)}
    >
      <Icon aria-hidden="true" />
      <div className="m-notice-copy">
        {title && <AlertTitle>{title}</AlertTitle>}
        {children && <AlertDescription>{children}</AlertDescription>}
      </div>
      {action && <AlertAction className="m-notice-action">{action}</AlertAction>}
    </Alert>
  );
}

export function ToastBanner({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Alert role="status" className={cn("toast m-toast-banner", className)}>
      <Info aria-hidden="true" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export function ToastRegion(
  props: React.ComponentProps<typeof BaseToaster>,
) {
  const container = usePortalContainer();
  return <BaseToaster container={props.container ?? container} {...props} />;
}

const toastTypes = { info: "info", ok: "success", review: "warning", critical: "error" } as const;

/**
 * One transient confirmation in the corner of the frame. `ApplicationFrame`
 * hosts the region, so nothing else needs mounting. Returns a function that
 * dismisses the message early. A critical tone is announced assertively.
 * Raise it after a `Modal` closes: an open modal covers the region.
 */
export function notify(
  message: string,
  { detail, tone }: { detail?: string; tone?: keyof typeof toastTypes } = {},
) {
  const id = toast.add({
    title: message,
    description: detail,
    type: tone && toastTypes[tone],
    priority: tone === "critical" ? "high" : "low",
  });
  return () => toast.close(id);
}

export { HelpTip } from "./primitives";

export function Shortcut({
  keys,
  className,
}: {
  keys: string | readonly string[];
  className?: string;
}) {
  if (typeof keys === "string")
    return <Kbd className={className}>{keys}</Kbd>;
  return (
    <KbdGroup className={className}>
      {keys.map((key) => (
        <Kbd key={key}>{key}</Kbd>
      ))}
    </KbdGroup>
  );
}

export function BreadcrumbTrail({
  items,
  label = "Breadcrumb",
}: {
  items: readonly { label: string; onSelect?: () => void }[];
  label?: string;
}) {
  if (!items.length) return null;
  return (
    <Breadcrumb aria-label={label} className="m-breadcrumb">
      <BreadcrumbList>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <React.Fragment key={item.label + "-" + i}>
              <BreadcrumbItem>
                {last || !item.onSelect ? (
                  <BreadcrumbPage className="m-breadcrumb-current">
                    <span>{item.label}</span>
                  </BreadcrumbPage>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="m-breadcrumb-link"
                    onClick={item.onSelect}
                  >
                    {item.label}
                  </Button>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator className="m-breadcrumb-sep" />}
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export type ActionMenuItem = {
  label: string;
  onSelect: () => void;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
};

export function ActionMenu({
  label,
  heading,
  trigger,
  items,
  align = "end",
  side = "bottom",
}: {
  label: string;
  heading?: string;
  trigger: React.ReactElement;
  items: readonly ActionMenuItem[];
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
}) {
  const container = usePortalContainer();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu modal={false}>
      <HelpTip label={label} delay={400}>
        <DropdownMenuTrigger
          ref={triggerRef}
          aria-label={label}
          render={trigger}
        />
      </HelpTip>
      <DropdownMenuContent
        container={container}
        align={align}
        side={side}
        className="m-popup m-menu-content"
      >
        {heading && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{heading}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        {items.map((item) => (
          <DropdownMenuItem
            key={item.label}
            variant={item.destructive ? "destructive" : "default"}
            disabled={item.disabled}
            onClick={() => {
              // Record the persistent trigger before launching overlays so
              // dialog/inspector dismissal restores focus to a connected opener.
              setPendingFocusOrigin(triggerRef.current);
              triggerRef.current?.focus({ preventScroll: true });
              item.onSelect();
            }}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.shortcut && (
              <DropdownMenuShortcut>{item.shortcut}</DropdownMenuShortcut>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { Disclosure as CollapsibleSection };

export function AccordionList({
  items,
  className,
}: {
  items: readonly {
    id: string;
    title: React.ReactNode;
    content: React.ReactNode;
  }[];
  className?: string;
}) {
  return (
    <Accordion className={cn("m-accordion", className)}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionTrigger>{item.title}</AccordionTrigger>
          <AccordionContent>{item.content}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function PopoverPanel({
  triggerHint, anchor,
  open: controlled, onOpenChange: notify, closable = false, finalFocus, onInspect, onExpand,
  trigger,
  title,
  description,
  children,
  align = "center",
  side = "top",
  className,
}: {
  triggerHint?: string;
  open?: boolean;
  onOpenChange?: (open:boolean)=>void;
  closable?: boolean;
  onInspect?: (surface: HTMLElement | null) => void;
  onExpand?: (surface: HTMLElement | null) => void;
  finalFocus?: React.ComponentProps<typeof PopoverContent>["finalFocus"];
  anchor?: React.ComponentProps<typeof PopoverContent>["anchor"];
  trigger?: React.ReactElement;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const container = usePortalContainer();
  const preview = React.useRef<HTMLDivElement>(null);
  const triggerElement = React.useRef<HTMLButtonElement>(null);
  const [localOpen, setLocalOpen] = React.useState(false);
  const open = controlled ?? localOpen;
  const onOpenChange = React.useCallback((next: boolean) => {
    if (controlled === undefined) setLocalOpen(next);
    notify?.(next);
  }, [controlled, notify]);
  function dismiss() {
    // Base UI restores HTML elements only. Return to the exact SVG mark
    // on explicit dismissal, never on scroll, outside clicks or expansion.
    const target = typeof finalFocus === "object" ? finalFocus?.current : null;
    onOpenChange(false);
    if (target instanceof SVGElement) queueMicrotask(() => {
      if (target.isConnected && (document.activeElement === document.body ||
          preview.current?.contains(document.activeElement))) target.focus({ preventScroll: true });
    });
  }
  const move = useOverlayMove(preview, !!title && open, true);
  const scrolledAway = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!open) return;
    preview.current?.removeAttribute("data-replaced");
    scrolledAway.current = false;
    // Charts can replace their SVG markers. Resolve the virtual anchor on
    // each scroll, using its stable context element for the clipping chain.
    const resolve = () => {
      if (!anchor) return triggerElement.current;
      if (typeof anchor === "function") return anchor() ?? triggerElement.current;
      if ("current" in anchor) return anchor.current ?? triggerElement.current;
      return anchor;
    };
    const target = resolve();
    const source = target instanceof Element ? target : target?.contextElement;
    if (!source) return;
    const clips: Element[] = [];
    for (let el = source.parentElement; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.overflowX !== "visible" || style.overflowY !== "visible") clips.push(el);
    }
    const header = source.closest("tbody")?.closest("table")?.querySelector("thead th");
    const check = (event: Event) => {
      if (event.target instanceof Element && !event.target.contains(source)) return;
      const popup = preview.current;
      if (!popup || popup.parentElement?.hasAttribute("data-moved-preview")) return;
      const rect = resolve()?.getBoundingClientRect();
      let top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      let left = 0, right = innerWidth, bottom = innerHeight;
      for (const clip of clips) {
        const box = clip.getBoundingClientRect();
        top = Math.max(top, box.top);
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
        bottom = Math.min(bottom, box.bottom);
      }
      if (!rect || rect.bottom <= top || rect.top >= bottom ||
          rect.right <= left || rect.left >= right) {
        scrolledAway.current = true;
        onOpenChange(false);
      }
    };
    window.addEventListener("scroll", check, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", check, true);
  }, [open, anchor, onOpenChange]);
  const [top, setTop] = React.useState(12);
  return (
    <Popover open={open} onOpenChange={(open) => {
      onOpenChange?.(open);
      if (!open) return;
      const bar = container?.current?.querySelector(":scope > .shell > .body > .bar");
      setTop((bar?.getBoundingClientRect().bottom ?? 0) + 12);
    }}>
      {trigger && (triggerHint ? (
        <HelpTip label={triggerHint} delay={400}>
          <PopoverTrigger ref={triggerElement} render={trigger} />
        </HelpTip>
      ) : <PopoverTrigger ref={triggerElement} render={trigger} />)}
      <PopoverContent
        anchor={anchor}
        onWheel={scrollBehindOverlay}
        sideOffset={8}
        ref={preview}
        initialFocus={closable ? preview : undefined}
        onKeyDownCapture={(event) => {
          move.key(event);
          if (event.key !== "Escape" || !closable || event.defaultPrevented) return;
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        }}
        container={container}
        align={align}
        side={side}
        finalFocus={!open && scrolledAway.current ? false : finalFocus}
        collisionPadding={{ top, bottom: 12, left: 12, right: 12 }}
        className={cn("m-popup m-popover-content", closable && "m-preview", className)}
      >
        {(title || description) && (
          <PopoverHeader className="m-popover-heading" {...move.handle}>
            {title && <PopoverTitle>{title}</PopoverTitle>}
            {closable && (
              <OverlayActions
                close={dismiss}
                onExpand={onExpand && (() => {
                  onOpenChange(false);
                  // The dialogue takes this surface's place, so skip its exit.
                  onExpand(preview.current);
                  preview.current?.setAttribute("data-replaced", "");
                })}
                onInspect={onInspect && (() => {
                  onOpenChange(false);
                  onInspect(preview.current);
                  preview.current?.setAttribute("data-replaced", "");
                })}
              />
            )}
          </PopoverHeader>
        )}
        {description && <PopoverDescription>{description}</PopoverDescription>}
        {children}
      </PopoverContent>
    </Popover>
  );
}

export function HoverDetail({
  trigger,
  children,
  align = "center",
  side = "bottom",
  className,
}: {
  trigger: React.ReactElement;
  children: React.ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const container = usePortalContainer();
  return (
    <HoverCard>
      <HoverCardTrigger render={trigger} />
      <HoverCardContent
        container={container}
        align={align}
        side={side}
        className={cn("m-popup", className)}
      >
        {children}
      </HoverCardContent>
    </HoverCard>
  );
}

type MenuOption = {
  value: string;
  label: string;
  swatch?: "accent" | "ok" | "review" | "critical";
};

function normaliseOptions(options: readonly (string | MenuOption)[]) {
  return options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt,
  );
}

type FieldText = {
  label: string;
  hint?: string;
  error?: string;
};
type FormFieldProps =
  | (React.ComponentProps<typeof Input> & FieldText & { multiline?: false })
  | (React.ComponentProps<typeof Textarea> & FieldText & { multiline: true });

/** One labelled text control. Set `multiline` for notes that run over a line. */
export function FormField({ label, hint, error, id, ...props }: FormFieldProps) {
  const generated = React.useId();
  const fieldId = id ?? generated;
  const control = {
    id: fieldId,
    "aria-describedby":
      [
        props["aria-describedby"],
        hint && fieldId + "-hint",
        error && fieldId + "-error",
      ].filter(Boolean).join(" ") || undefined,
    "aria-invalid": error ? true : props["aria-invalid"],
  };
  let field: React.ReactNode;
  if (props.multiline) {
    const { multiline, ...textarea } = props;
    field = <Textarea {...textarea} {...control} />;
  } else {
    const { multiline, ...input } = props;
    field = <Input {...input} {...control} />;
  }
  return (
    <div className="m-form-field">
      <Label htmlFor={fieldId}>{label}{props.required && <span aria-hidden="true">*</span>}</Label>
      {field}
      {hint && <small id={fieldId + "-hint"}>{hint}</small>}
      {error && <small role="alert" id={fieldId + "-error"}>{error}</small>}
    </div>
  );
}

export function BooleanField({
  kind = "checkbox",
  label,
  checked,
  onChange,
  disabled,
  name,
}: {
  kind?: "checkbox" | "switch";
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  name?: string;
}) {
  const Control = kind === "switch" ? Switch : Checkbox;
  return (
    <Label className="m-choice-label">
      <Control
        aria-label={label}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        name={name}
      />
      {label}
    </Label>
  );
}

type SingleSelection = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
};

export function RadioField({
  label,
  value,
  onChange,
  options,
  name,
  disabled,
}: SingleSelection & { name?: string; disabled?: boolean }) {
  const id = React.useId();
  return (
    <div className="m-form-field">
      <strong id={id}>{label}</strong>
      <RadioGroup
        aria-labelledby={id}
        className="m-choice-row"
        value={value}
        name={name}
        disabled={disabled}
        onValueChange={onChange}
      >
        {normaliseOptions(options).map((item) => (
          <Label key={item.value} className="m-choice-label">
            <Radio.Root value={item.value} aria-label={item.label} />
            {item.label}
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}

function menuLabel(option: MenuOption) {
  return option.swatch ? (
    <span className="m-menu-label">
      <span aria-hidden="true" className="m-menu-swatch" data-tone={option.swatch} />
      {option.label}
    </span>
  ) : option.label;
}

export function SelectMenu({
  label,
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  size = "default",
  className,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly (string | MenuOption)[];
  placeholder?: string;
  size?: "sm" | "default";
  className?: string;
}) {
  const container = usePortalContainer();
  const list = normaliseOptions(options);
  const selected = list.find((opt) => opt.value === value);
  const itemLabels = Object.fromEntries(
    list.map((opt) => [opt.value, opt.label]),
  );
  return (
    <Select
      value={value}
      items={itemLabels}
      onValueChange={(next) => {
        if (next != null) onValueChange(String(next));
      }}
    >
      <SelectTrigger
        aria-label={label}
        size={size}
        className={cn("m-select-trigger", className)}
      >
        <SelectValue placeholder={placeholder}>
          {selected ? menuLabel(selected) : null}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="m-popup" container={container}>
        <SelectGroup>
          {list.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {menuLabel(opt)}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function ToggleChoice({
  label,
  value,
  onChange,
  options,
  size = "sm",
  variant = "outline",
  className,
}: SingleSelection & {
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline";
  className?: string;
}) {
  const list = normaliseOptions(options);
  return (
    <ToggleGroup
      aria-label={label}
      value={value ? [value] : []}
      onValueChange={(next) => {
        const chosen = next[0];
        if (chosen !== undefined) onChange(String(chosen));
      }}
      size={size}
      variant={variant}
      className={cn("m-toggle-choice", className)}
    >
      {list.map((opt) => (
        <ToggleGroupItem key={opt.value} value={opt.value}>
          <Check aria-hidden="true" />
          {opt.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onValueChange,
  className,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
  className?: string;
}) {
  return (
    <Slider
      aria-label={label}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={(next) => {
        const v = Array.isArray(next) ? next[0] : next;
        if (typeof v === "number" && Number.isFinite(v)) onValueChange(v);
      }}
      className={className}
    />
  );
}

export function SearchInput({
  id,
  value,
  onChange,
  placeholder,
  label,
  className,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <InputGroup className={cn("m-search-group", className)}>
      <InputGroupAddon align="inline-start">
        <Search aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        id={id}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <InputGroupAddon align="inline-end">
          <HelpTip label="Clear search" delay={400}>
            <InputGroupButton
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => {
                onChange("");
                inputRef.current?.focus({ preventScroll: true });
              }}
            >
              <X aria-hidden="true" />
            </InputGroupButton>
          </HelpTip>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

export function PageNav({
  page,
  totalPages,
  onPageChange,
  label = "Pagination",
  previousLabel = "Previous",
  nextLabel = "Next",
  compact = false,
  showBounds = false,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  compact?: boolean;
  showBounds?: boolean;
}) {
  if (totalPages <= 1) return null;
  const current = Math.max(0, Math.min(page, totalPages - 1));
  return (
    <Pagination aria-label={label} className="m-pagination">
      <PaginationContent>
        {showBounds && (
          <PaginationItem>
            <Action
              type="button"
              emphasis="text"
              disabled={current === 0}
              onClick={() => onPageChange(0)}
            >
              First
            </Action>
          </PaginationItem>
        )}
        <PaginationItem>
          <HelpTip delay={400} label={previousLabel}>
            <Action
              type="button"
              emphasis={compact ? undefined : "text"}
              className={compact ? "m-icon-only" : undefined}
              aria-label={compact ? previousLabel : undefined}
              disabled={current === 0}
              onClick={() => onPageChange(Math.max(0, current - 1))}
            >
              <ChevronLeft aria-hidden="true" />
              {!compact && previousLabel}
            </Action>
          </HelpTip>
        </PaginationItem>
        <PaginationItem>
          <span className="m-page-status" role="status">
            Page {current + 1} of {totalPages}
          </span>
        </PaginationItem>
        <PaginationItem>
          <HelpTip delay={400} label={nextLabel}>
            <Action
              type="button"
              emphasis={compact ? undefined : "text"}
              className={compact ? "m-icon-only" : undefined}
              aria-label={compact ? nextLabel : undefined}
              disabled={current >= totalPages - 1}
              onClick={() => onPageChange(Math.min(totalPages - 1, current + 1))}
            >
              {!compact && nextLabel}
              <ChevronRight aria-hidden="true" />
            </Action>
          </HelpTip>
        </PaginationItem>
        {showBounds && (
          <PaginationItem>
            <Action
              type="button"
              emphasis="text"
              disabled={current >= totalPages - 1}
              onClick={() => onPageChange(totalPages - 1)}
            >
              Last
            </Action>
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
}

export function SideSheet({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  side = "right",
  footer,
  children,
  className,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  trigger?: React.ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const container = usePortalContainer();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger render={trigger} />}
      <SheetContent container={container} side={side} className={className}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="m-sheet-body">{children}</div>
        {footer && <SheetFooter>{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  );
}

const Divider = Separator;
const FieldLabel = Label;
const ScrollBox = ScrollArea;
const ButtonBar = ButtonGroup;

export {
  Divider,
  FieldLabel,
  ScrollBox,
  ButtonBar,
  toast,
  createToastManager,
  useToastManager,
  TooltipProvider,
  ButtonGroupSeparator,
  ButtonGroupText,
  ScrollBar,
};
