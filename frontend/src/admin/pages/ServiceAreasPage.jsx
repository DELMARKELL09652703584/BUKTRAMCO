import React from 'react';
import { MapPin, Percent, Plus, Save } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Service Coverage municipalities, explicit Save-button fare tariff controls,
 * and authorized cooperative discount rules.
 */
export default function ServiceAreasPage() {
  const { serviceAreas, discountPolicies, updateServiceArea, createDiscountPolicy, updateDiscountPolicy } = useApp();
  const [discName, setDiscName] = React.useState('');
  const [discPct, setDiscPct] = React.useState('15');
  const [fareDrafts, setFareDrafts] = React.useState({});

  function getAreaDraft(area) {
    return fareDrafts[area.id] || { baseFarePhp: area.baseFarePhp, perKmPhp: area.perKmPhp };
  }

  function setAreaDraft(area, patch) {
    const current = getAreaDraft(area);
    setFareDrafts(prev => ({ ...prev, [area.id]: { ...current, ...patch } }));
  }

  async function handleSaveAreaTariff(area) {
    const draft = getAreaDraft(area);
    await updateServiceArea(area.id, {
      baseFarePhp: Number(draft.baseFarePhp),
      perKmPhp: Number(draft.perKmPhp),
    });
    setFareDrafts(prev => {
      const next = { ...prev };
      delete next[area.id];
      return next;
    });
  }

  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#f1f5f9] pb-4">
          <CardTitle className="flex items-center gap-2">
            <MapPin size={17} className="text-[#2563eb]" /> Service Coverage &amp; Fare Tariffs
          </CardTitle>
          <CardDescription>Valencia &amp; Malaybalay are active pilot corridors; Maramag, Don Carlos, and Quezon remain pending authority approval.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Municipality</TableHead>
                <TableHead>Coverage Stage</TableHead>
                <TableHead>Base Flagdown (₱)</TableHead>
                <TableHead>Per km (₱)</TableHead>
                <TableHead>LTFRB Region X</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {serviceAreas.map(area => {
                const draft = getAreaDraft(area);
                const isDirty = Number(draft.baseFarePhp) !== Number(area.baseFarePhp)
                  || Number(draft.perKmPhp) !== Number(area.perKmPhp);
                return (
                  <TableRow key={area.id}>
                    <TableCell>
                      <div className="font-bold text-[#0b1f3a]">{area.municipality}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#64748b]">{area.authorityNote}</div>
                    </TableCell>
                    <TableCell><StatusBadge status={area.authorityStatus} /></TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="20"
                        className="h-9 w-24 text-xs font-extrabold tabular-nums"
                        value={draft.baseFarePhp}
                        onChange={e => setAreaDraft(area, { baseFarePhp: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="5"
                        className="h-9 w-24 text-xs font-extrabold tabular-nums"
                        value={draft.perKmPhp}
                        onChange={e => setAreaDraft(area, { perKmPhp: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch checked={Boolean(area.ltfrbConfirmed)} onCheckedChange={checked => updateServiceArea(area.id, { ltfrbConfirmed: checked })} />
                        <span className="text-xs font-semibold text-[#475569]">{area.ltfrbConfirmed ? 'Confirmed' : 'Pending'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant={isDirty ? 'default' : 'outline'}
                        disabled={!isDirty}
                        onClick={() => handleSaveAreaTariff(area)}
                        className="h-8.5 gap-1.5 rounded-xl text-xs font-bold"
                      >
                        <Save size={12} /> {isDirty ? 'Save Rates' : 'Saved'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#f1f5f9] pb-4">
          <CardTitle className="flex items-center gap-2">
            <Percent size={17} className="text-[#2563eb]" /> Authorized Discount Policies
          </CardTitle>
          <CardDescription>Manage legally mandated and cooperative promo discounts applied during fare calculation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <form
            onSubmit={e => { e.preventDefault(); if (!discName.trim()) return; createDiscountPolicy({ name: discName, discountPct: Number(discPct) }); setDiscName(''); }}
            className="admin-toolbar-well grid gap-3 p-3.5 sm:grid-cols-[1fr_120px_auto] sm:items-end"
          >
            <div className="space-y-1">
              <Label className="text-[11px] font-bold text-[#475569]">Discount Policy Name</Label>
              <Input value={discName} onChange={e => setDiscName(e.target.value)} placeholder="e.g. Solo Parent / Student Discount" className="h-9.5 bg-white text-xs" required />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-bold text-[#475569]">Discount (%)</Label>
              <Input type="number" min="1" max="100" value={discPct} onChange={e => setDiscPct(e.target.value)} className="h-9.5 bg-white text-xs font-bold tabular-nums" required />
            </div>
            <Button type="submit" size="sm" className="h-9.5 rounded-xl font-bold"><Plus size={14} /> Add Discount</Button>
          </form>

          <div className="divide-y divide-[#f1f5f9]">
            {discountPolicies.map(d => (
              <div key={d.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                <div>
                  <div className="text-[13px] font-bold text-[#0b1f3a]">{d.name}</div>
                  <div className="mt-0.5 text-[#64748b]">{d.discountPct}% fare discount · {d.requiresIdCheck ? 'Requires ID verification on board' : 'No ID required'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#64748b]">{d.isActive ? 'Enabled' : 'Paused'}</span>
                  <Switch checked={d.isActive} onCheckedChange={checked => updateDiscountPolicy(d.id, { isActive: checked })} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
