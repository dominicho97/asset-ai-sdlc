import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {DashboardPage} from './DashboardPage';

vi.mock('recharts',()=>({
  ResponsiveContainer:()=>null, Area:()=>null,Bar:()=>null,BarChart:()=>null,CartesianGrid:()=>null,Line:()=>null,ComposedChart:()=>null,
  Tooltip:()=>null,XAxis:()=>null,YAxis:()=>null,
}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
test('exposes loading, chart summaries and empty work lists',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({
    today:'2026-12-10',metrics:{open_value_cents:0,expected_revenue_cents:0,won_this_month_cents:0,won_this_month_count:0},
    months:[{month:'2026-12',won_value_cents:0,won_count:0}],pipeline:[],follow_ups:[],recent_activity:[],recent_total:0,
  })));
  render(<QueryClientProvider client={new QueryClient()}><DashboardPage/></QueryClientProvider>);
  expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard');
  expect(await screen.findByRole('figure',{name:/Revenue won by month: December 2026 USD/})).toBeVisible();
  expect(screen.getByRole('figure',{name:/Deals won by month: December 2026 0/})).toBeVisible();
  expect(screen.getByRole('heading',{name:'Expected revenue'})).toBeVisible();
  expect(screen.queryByText(/conversion rate/i)).toBeNull();
  expect(screen.getByText('No outstanding follow-ups.')).toBeVisible();
  expect(screen.getByText('No activity yet.')).toBeVisible();
});
