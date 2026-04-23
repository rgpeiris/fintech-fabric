import React, { useState } from 'react';
import { Search, BookOpen, Clock, Activity, Network, ChevronRight, Download } from 'lucide-react';
import { cn } from '@aff/shared';

const API_DOMAINS = [
  {
    name: 'Payments',
    apis: [
      { id: 'pay-orig', name: 'Payment Origination', version: 'v2.1', status: 'Active', method: 'POST', path: '/v2/payments/originate' },
      { id: 'pay-status', name: 'Payment Status', version: 'v2.0', status: 'Active', method: 'GET', path: '/v2/payments/{id}/status' },
      { id: 'pay-cancel', name: 'Payment Cancellation', version: 'v1.5', status: 'Deprecated', method: 'DELETE', path: '/v1/payments/{id}' }
    ]
  },
  {
    name: 'Lending',
    apis: [
      { id: 'loan-create', name: 'Loan Application', version: 'v3.0', status: 'Active', method: 'POST', path: '/v3/lending/apply' },
      { id: 'loan-sched', name: 'Amortization Schedule', version: 'v1.2', status: 'Active', method: 'GET', path: '/v1/lending/schedule/{id}' }
    ]
  },
  {
    name: 'Accounts',
    apis: [
      { id: 'acc-bal', name: 'Account Balance', version: 'v4.1', status: 'Active', method: 'GET', path: '/v4/accounts/{id}/balance' },
      { id: 'acc-hist', name: 'Transaction History', version: 'v4.1', status: 'Active', method: 'GET', path: '/v4/accounts/{id}/transactions' }
    ]
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('swagger');
  const [selectedApi, setSelectedApi] = useState(API_DOMAINS[0].apis[0]);
  const [activeDomain, setActiveDomain] = useState('Payments');

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] md:flex-row gap-6">
      {/* Left Panel: Domain Grouped APIs */}
      <div className="w-full md:w-80 flex flex-col bg-surface-container-lowest border border-outline-variant/20 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant/20 bg-surface-container-low/30">
          <h2 className="text-lg font-bold text-primary flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-secondary" />
            API Catalog
          </h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4" />
            <input 
              type="text" 
              placeholder="Filter APIs..."
              className="w-full bg-surface border border-outline-variant/30 rounded-lg py-1.5 pl-9 pr-4 text-sm focus:outline-none focus:border-primary/50"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {API_DOMAINS.map(domain => (
            <div key={domain.name} className="border-b border-outline-variant/10 last:border-0">
              <button 
                className="w-full flex items-center justify-between p-3 bg-surface-container-low hover:bg-surface-container-high transition-colors"
                onClick={() => setActiveDomain(activeDomain === domain.name ? '' : domain.name)}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{domain.name} Domain</span>
                <ChevronRight className={cn(
                  "w-4 h-4 text-outline transition-transform",
                  activeDomain === domain.name ? "rotate-90" : ""
                )} />
              </button>
              
              {activeDomain === domain.name && (
                <div className="divide-y divide-outline-variant/5">
                  {domain.apis.map(api => (
                    <button
                      key={api.id}
                      onClick={() => setSelectedApi(api)}
                      className={cn(
                        "w-full text-left p-3 hover:bg-surface transition-colors flex flex-col gap-1",
                        selectedApi.id === api.id ? "bg-primary/5 border-l-2 border-primary" : "pl-3.5 border-l-2 border-transparent"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary">{api.name}</span>
                        <span className={cn(
                          "text-[9px] font-bold px-1.5 py-0.5 rounded",
                          api.status === 'Active' ? "bg-success/20 text-success" : "bg-outline/20 text-outline"
                        )}>{api.status}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className={cn(
                          "font-mono font-bold text-[10px]",
                          api.method === 'GET' ? "text-secondary" :
                          api.method === 'POST' ? "text-success" :
                          api.method === 'DELETE' ? "text-error" : "text-outline"
                        )}>{api.method}</span>
                        <span className="text-outline truncate">{api.path}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col bg-surface-container-lowest border border-outline-variant/20 rounded-xl overflow-hidden shadow-sm">
        {/* Header */}
        <div className="p-6 border-b border-outline-variant/20">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold tracking-tight text-primary">{selectedApi.name}</h1>
                <span className="px-2 py-0.5 bg-surface-container-high rounded text-xs font-mono font-bold text-outline">{selectedApi.version}</span>
                <span className={cn(
                  "px-2 py-0.5 rounded text-xs font-bold",
                  selectedApi.status === 'Active' ? "bg-success/20 text-success" : "bg-outline/20 text-outline"
                )}>{selectedApi.status}</span>
              </div>
              <p className="text-sm text-outline flex items-center gap-2">
                <span className="font-bold text-primary">Domain:</span> {API_DOMAINS.find(d => d.apis.some(a => a.id === selectedApi.id))?.name} 
                <span className="mx-2 text-outline-variant">|</span>
                <span className="font-bold text-primary">Base URL:</span> https://gateway.aff.internal/gateway
              </p>
            </div>
            <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-primary/90 transition-colors">
              <Download className="w-4 h-4" />
              Export Spec
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-6 border-b border-outline-variant/20 bg-surface-container-low/30">
          {[
            { id: 'swagger', label: 'Swagger Viewer', icon: BookOpen },
            { id: 'versions', label: 'Versions', icon: Clock },
            { id: 'metrics', label: 'Usage Metrics', icon: Activity },
            { id: 'dependencies', label: 'Dependencies', icon: Network }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-3 text-sm font-bold tracking-wide border-b-2 transition-colors",
                activeTab === tab.id 
                  ? "border-primary text-primary" 
                  : "border-transparent text-outline hover:text-primary hover:border-outline-variant"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'swagger' && (
            <div className="space-y-4">
              <div className="bg-surface-container-low border border-outline-variant/30 rounded-lg p-4 font-mono text-sm shadow-sm opacity-80 backdrop-blur-sm relative">
                <div className="absolute inset-0 flex items-center justify-center bg-surface/50 backdrop-blur-md rounded-lg z-10">
                  <div className="bg-white p-4 rounded-xl shadow-lg border border-outline-variant/20 text-center">
                    <BookOpen className="w-8 h-8 text-secondary mx-auto mb-2" />
                    <h3 className="font-bold text-primary text-lg">Swagger / OpenAPI Viewer</h3>
                    <p className="text-xs text-outline mt-1">Interactive API documentation rendering here</p>
                  </div>
                </div>
                <pre className="text-secondary opacity-30">
{`openapi: 3.0.0
info:
  title: ${selectedApi.name}
  version: ${selectedApi.version}
paths:
  ${selectedApi.path}:
    ${selectedApi.method.toLowerCase()}:
      summary: Executes operation for ${selectedApi.name}
      responses:
        '200':
          description: Successful response
`}
                </pre>
              </div>
            </div>
          )}
          
          {activeTab === 'metrics' && (
            <div className="grid grid-cols-3 gap-6">
              <div className="bg-surface-container-lowest border border-outline-variant/20 p-5 rounded-xl shadow-sm">
                <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-2">Throughput</div>
                <div className="text-3xl font-black text-primary tabular-nums">1.2k <span className="text-sm font-normal text-outline">TPS</span></div>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant/20 p-5 rounded-xl shadow-sm">
                <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-2">Avg Latency</div>
                <div className="text-3xl font-black text-secondary tabular-nums">45<span className="text-sm font-normal text-outline">ms</span></div>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant/20 p-5 rounded-xl shadow-sm border-l-4 border-l-success">
                <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-2">Success Rate</div>
                <div className="text-3xl font-black text-primary tabular-nums">99.98<span className="text-sm font-normal text-outline">%</span></div>
              </div>
            </div>
          )}
          
          {(activeTab === 'versions' || activeTab === 'dependencies') && (
            <div className="flex items-center justify-center h-full text-outline">
              <div className="text-center">
                <h3 className="text-lg font-bold text-primary mb-1">Coming Soon</h3>
                <p className="text-sm">This module is part of the next AFF platform release.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
