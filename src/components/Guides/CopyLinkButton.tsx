'use client';

import { Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/sonner';
import shareLink, { type ShareTarget } from '@/lib/share-link';

const TARGETS: [ShareTarget, string][] = [
  ['copy', '複製連結'],
  ['instagram', '複製 Instagram 用連結'],
  ['threads', '複製 Threads 用連結'],
];

/** Copies the article's address, tagged with where it will be shared. */
export default function CopyLinkButton({ slug }: { slug: string }) {
  async function copy(target: ShareTarget) {
    const link = shareLink(slug, target);
    try {
      await navigator.clipboard.writeText(link);
      toast.success('已複製連結');
    } catch {
      // Some in-app browsers block copying; show the link so it can be copied by hand.
      toast.error('無法自動複製，請手動複製', { description: link });
    }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Link2 />
          複製連結
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {TARGETS.map(([target, label]) => (
          <DropdownMenuItem key={target} onSelect={() => { copy(target); }}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
