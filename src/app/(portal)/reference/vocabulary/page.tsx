'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, MessageSquareText, PlusCircle, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { apiErrorMessage, endpoints } from '@/lib/api';
import type { VocabularyTermRow } from '@/lib/api';

/**
 * Words we teach every farmer's app, without shipping a release.
 *
 * WHAT THIS SCREEN IS FOR. The quick-record parser carries a
 * vocabulary built into the app. That holds until the speech
 * recogniser invents a new way to mangle a word, which it does
 * constantly and only ever in production: one spoken "gumboro
 * vaccine" has come back as "gongoro Basin" and as "bunguru", one
 * spoken "lasota" as "lasuta" and as "last soda". Adding the word
 * here means every phone understands it on its next sync, with no
 * build, no review and no wait.
 *
 * A TERM REACHES EVERY FARMER ON THE PLATFORM, which is why the
 * screen is deliberately plain about what each field does and why
 * nothing here deletes. A word that turns out to be wrong is switched
 * off: it stops reaching phones and the record of who added it stays.
 */

/** Only these carry a canonical name. Mirrors TermRules::NAMED_KINDS. */
const NAMED_KINDS = ['vaccination', 'treatment'];

/** What a token may contain, matching the server and the parser. */
const TOKEN_PATTERN = /^[a-z0-9]+(?: [a-z0-9]+)*$/;

const KIND_LABEL: Record<string, string> = {
  expense: 'Money out', produce_sale: 'Produce sale', dead: 'Mortality',
  culled: 'Culled', sold: 'Sold', lost: 'Lost', feed: 'Feed', water: 'Water',
  eggs: 'Eggs', weight: 'Bird weight', vaccination: 'Vaccination',
  treatment: 'Treatment', egg_weight: 'Egg weight',
};

export default function VocabularyPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VocabularyTermRow | null>(null);
  const perPage = 100;

  const list = useQuery({
    queryKey: ['vocabulary-terms', { q, kind, page }],
    queryFn: () => endpoints.listVocabularyTerms({
      q: q || undefined,
      kind: kind || undefined,
      page,
      per_page: perPage,
    }),
    placeholderData: (prev) => prev,
  });

  const setActive = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      endpoints.updateVocabularyTerm(id, { active }),
    onSuccess: (_d, v) => {
      toast.success(v.active
        ? 'Word switched on. Phones pick it up on their next sync.'
        : 'Word switched off. Phones stop using it on their next sync.');
      qc.invalidateQueries({ queryKey: ['vocabulary-terms'] });
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const kinds = list.data?.kinds ?? Object.keys(KIND_LABEL);

  return (
    <div>
      <PageHeader
        title="App vocabulary"
        description="Words the farmers' apps learn without an update. Added here, understood on every phone at its next sync."
        actions={
          <Button onClick={() => setCreating(true)}>
            <PlusCircle className="h-4 w-4" /> Teach a word
          </Button>
        }
      />

      <Card className="mb-4">
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => { e.preventDefault(); setPage(1); }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-brand-muted)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a word, a name or a note…"
              className="pl-9"
            />
          </div>
          <select
            value={kind}
            onChange={(e) => { setKind(e.target.value); setPage(1); }}
            className="h-10 rounded-[var(--radius-button)] border border-[var(--color-brand-border)] bg-white px-3 text-sm"
          >
            <option value="">Any record type</option>
            {kinds.map((k) => (
              <option key={k} value={k}>{KIND_LABEL[k] ?? k}</option>
            ))}
          </select>
          <Button type="submit" variant="secondary">Apply</Button>
        </form>
      </Card>

      {list.isLoading && !list.data ? (
        <Card>{[...Array(6)].map((_, i) => <Skeleton key={i} className="mb-2 h-10" />)}</Card>
      ) : (list.data?.terms.length ?? 0) === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="No words taught yet"
          description="When a farmer's phone mishears something, add what it heard here and every app understands it from the next sync."
        />
      ) : (
        <>
          <Table>
            <THead>
              <TR>
                <TH>What the phone hears</TH>
                <TH>Means</TH>
                <TH>Saved as</TH>
                <TH>Why it was added</TH>
                <TH>Live</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {list.data?.terms.map((t) => (
                <TR key={t.id}>
                  <TD className="font-mono text-xs font-medium">{t.token}</TD>
                  <TD>{KIND_LABEL[t.kind] ?? t.kind}</TD>
                  <TD className="text-[var(--color-brand-muted)]">{t.value ?? '—'}</TD>
                  <TD className="max-w-[22rem] truncate text-xs text-[var(--color-brand-muted)]">
                    {t.note ?? '—'}
                  </TD>
                  <TD>
                    {t.active
                      ? <Badge tone="success">On</Badge>
                      : <Badge tone="muted">Off</Badge>}
                  </TD>
                  <TD className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(t)}>Edit</Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={setActive.isPending}
                        onClick={() => setActive.mutate({ id: t.id, active: !t.active })}
                      >
                        {t.active ? 'Switch off' : 'Switch on'}
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          {list.data?.meta && (
            <Pagination
              page={list.data.meta.currentPage}
              lastPage={list.data.meta.lastPage}
              total={list.data.meta.total}
              perPage={list.data.meta.perPage}
              onChange={setPage}
            />
          )}
        </>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="w-[min(640px,calc(100vw-2rem))]">
          <DialogHeader>
            <DialogTitle>Teach a word</DialogTitle>
            <DialogDescription>
              Every farmer&rsquo;s app picks this up at its next sync. Nothing here
              is deleted later, only switched off.
            </DialogDescription>
          </DialogHeader>
          <TermForm
            kinds={kinds}
            onDone={() => {
              setCreating(false);
              qc.invalidateQueries({ queryKey: ['vocabulary-terms'] });
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="w-[min(640px,calc(100vw-2rem))]">
          <DialogHeader>
            <DialogTitle>Edit word</DialogTitle>
            <DialogDescription>
              Changing a word changes what every phone understands.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <TermForm
              term={editing}
              kinds={kinds}
              onDone={() => {
                setEditing(null);
                qc.invalidateQueries({ queryKey: ['vocabulary-terms'] });
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TermForm({
  term, kinds, onDone,
}: {
  term?: VocabularyTermRow;
  kinds: string[];
  onDone: () => void;
}) {
  const [token, setToken] = useState(term?.token ?? '');
  const [kind, setKind] = useState(term?.kind ?? 'vaccination');
  const [value, setValue] = useState(term?.value ?? '');
  const [note, setNote] = useState(term?.note ?? '');

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        token: token.trim().toLowerCase().replace(/\s+/g, ' '),
        kind,
        value: NAMED_KINDS.includes(kind) && value.trim() !== '' ? value.trim() : null,
        note: note.trim() === '' ? null : note.trim(),
      };
      return term
        ? endpoints.updateVocabularyTerm(term.id, payload)
        : endpoints.createVocabularyTerm(payload);
    },
    onSuccess: () => {
      toast.success(term ? 'Word updated.' : 'Word added. Phones pick it up on their next sync.');
      onDone();
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const cleaned = token.trim().toLowerCase().replace(/\s+/g, ' ');
  // The same rule the server and the parser apply, said before the
  // save rather than after: anything else could never match a
  // farmer's sentence, so storing it would be a silent no-op.
  const tokenOk = cleaned.length >= 2 && cleaned.length <= 40 && TOKEN_PATTERN.test(cleaned);
  const showsName = NAMED_KINDS.includes(kind);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => { e.preventDefault(); if (tokenOk) save.mutate(); }}
    >
      <div>
        <Label htmlFor="token">What the phone hears *</Label>
        <Input
          id="token"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="bunguru"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <p className="mt-1 text-xs text-[var(--color-brand-muted)]">
          Exactly as the recogniser produced it. Letters, numbers and single
          spaces only: no capitals, punctuation or hyphens, because the app
          strips those before it matches anything.
        </p>
        {token.trim() !== '' && !tokenOk && (
          <p className="mt-1 text-xs font-medium text-[var(--color-brand-danger,#b42318)]">
            That cannot be matched. Use 2 to 40 characters, lowercase letters,
            numbers and single spaces.
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="kind">What it means *</Label>
        <select
          id="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="h-10 w-full rounded-[var(--radius-button)] border border-[var(--color-brand-border)] bg-white px-3 text-sm"
        >
          {kinds.map((k) => (
            <option key={k} value={k}>{KIND_LABEL[k] ?? k}</option>
          ))}
        </select>
      </div>

      {showsName && (
        <div>
          <Label htmlFor="value">Saved as</Label>
          <Input
            id="value"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Gumboro (IBD)"
          />
          <p className="mt-1 text-xs text-[var(--color-brand-muted)]">
            The name written to the record. Leave blank and the app files it
            without one. A name here is matched against the flock&rsquo;s own
            protocol, which is what marks a scheduled dose as given.
          </p>
        </div>
      )}

      <div>
        <Label htmlFor="note">Why it was added</Label>
        <Input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Heard on a farm in Asaba, 29 Nov"
        />
        <p className="mt-1 text-xs text-[var(--color-brand-muted)]">
          For whoever wonders later whether a strange word is a mistake.
        </p>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={!tokenOk || save.isPending}>
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {term ? 'Save changes' : 'Teach it'}
        </Button>
      </DialogFooter>
    </form>
  );
}
