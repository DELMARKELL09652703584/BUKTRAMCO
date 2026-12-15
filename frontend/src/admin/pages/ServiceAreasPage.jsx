import React from 'react';
import { MapPin, Plus } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Service Coverage municipalities, LTFRB Region X tariffs, and authorized cooperative discounts.
 */
export default function ServiceAreasPage() {
  const { serviceAreas, discountPolicies, updateServiceArea, createDiscountPolicy, updateDiscountPolicy } = useApp();
  const [discName, setDiscName] = React.useState('');
  const [discPct, setDiscPct] = React.useState('15');

  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MapPin size={18} className="text-[#184a3a]" /> Service Coverage &amp; Fare Tariffs (Slide 3 &amp; Slide 10)</CardTitle>
          <CardDescription>Initial pilot: Valencia City &amp; Malaybalay City. Edit flagdown/per-km tariffs and confirm LTFRB Region X authority.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Municipality</TableHead>
                <TableHead>Coverage Stage</TableHead>
                <TableHead>Base Flagdown (₱)</TableHead>
                <TableHead>Per km (₱)</TableHead>
                <TableHead>LTFRB Region X</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {serviceAreas.map(area => (
                <TableRow key={area.id}>
                  <TableCell>
                    <div className="font-extrabold text-[#12332c]">{area.municipality}</div>
                    <div className="text-[11px] text-[#6d8c83]">{area.authorityNote}</div>
                  </TableCell>
                  <TableCell><StatusBadge status={area.authorityStatus} /></TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="20"
                      className="h-8.5 w-20 text-xs font-extrabold tabular-nums"
                      defaultValue={area.baseFarePhp}
                      onBlur={e => Number(e.target.value) !== area.baseFarePhp && updateServiceArea(area.id, { baseFarePhp: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="5"
                      className="h-8.5 w-20 text-xs font-extrabold tabular-nums"
                      defaultValue={area.perKmPhp}
                      onBlur={e => Number(e.target.value) !== area.perKmPhp && updateServiceArea(area.id, { perKmPhp: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch checked={Boolean(area.ltfrbConfirmed)} onCheckedChange={checked => updateServiceArea(area.id, { ltfrbConfirmed: checked })} />
                      <span className="text-xs font-semibold">{area.ltfrbConfirmed ? 'Confirmed' : 'Pending'}</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle>Authorized Discount Policies</CardTitle>
          <CardDescription>Configure cooperative discount rules validated during trip settlement</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={e => { e.preventDefault(); if (!discName.trim()) return; createDiscountPolicy({ name: discName, discountPct: Number(discPct) }); setDiscName(''); }}
            className="flex flex-wrap gap-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3"
          >
            <Input value={discName} onChange={e => setDiscName(e.target.value)} placeholder="New policy (e.g. Solo Parent / Promo)" className="h-9 flex-1 text-xs" />
            <Input type="number" min="1" max="100" value={discPct} onChange={e => setDiscPct(e.target.value)} className="h-9 w-24 text-xs font-bold tabular-nums" />
            <Button type="submit" size="sm"><Plus size={14} /> Add discount</Button>
          </form>
          <div className="divide-y divide-[#edf3f0]">
            {discountPolicies.map(d => (
              <div key={d.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <div className="font-extrabold text-[#12332c]">{d.name}</div>
                  <div className="text-[#607f76]">{d.discountPct}% discount · {d.requiresIdCheck ? 'Requires ID verification on board' : 'No ID required'}</div>
                </div>
                <Switch checked={d.isActive} onCheckedChange={checked => updateDiscountPolicy(d.id, { isActive: checked })} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
