#!/usr/bin/env node
import { Readable } from 'stream';
import { analyzeBitcoinAddress, analyzeEthereumAddress, analyzeHederaAccount, analyzeSolanaWallet, detectRugPullEthereum, detectPumpDumpSolana, analyzeCrossChainActivity, generateCrimeReport, checkAddressReputation } from './index.js';

// MCP Protocol Implementation for stdio
async function handleStdio() {
  const stdin = process.stdin;
  const stdout = process.stdout;

  // Set up stdin
  stdin.setEncoding('utf8');

  let buffer = '';

  stdin.on('data', (chunk) => {
    buffer += chunk;
    processBuffer();
  });

  function processBuffer() {
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.trim()) {
        try {
          const request = JSON.parse(line);
          handleRequest(request).then(response => {
            stdout.write(JSON.stringify(response) + '\n');
          }).catch(error => {
            const errorResponse = {
              jsonrpc: '2.0',
              id: request.id || null,
              error: {
                code: -32603,
                message: error.message
              }
            };
            stdout.write(JSON.stringify(errorResponse) + '\n');
          });
        } catch (error) {
          const errorResponse = {
            jsonrpc: '2.0',
            id: null,
            error: {
              code: -32700,
              message: 'Parse error'
            }
          };
          stdout.write(JSON.stringify(errorResponse) + '\n');
        }
      }
    }
  }

  async function handleRequest(request) {
    if (!request.jsonrpc || request.jsonrpc !== '2.0') {
      return {
        jsonrpc: '2.0',
        id: request.id || null,
        error: { code: -32600, message: 'Invalid Request' }
      };
    }

    if (request.method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id: request.id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: {}
          },
          serverInfo: {
            name: 'chainguard-crime-detector',
            version: '1.0.0',
            description: 'Multi-chain blockchain crime detection MCP server'
          }
        }
      };
    }

    if (request.method === 'tools/list') {
      const tools = [
        {
          name: 'analyze_bitcoin_address',
          description: 'Analyze Bitcoin address for suspicious activity and crime patterns',
          inputSchema: {
            type: 'object',
            properties: {
              address: { type: 'string', description: 'Bitcoin address to analyze' }
            },
            required: ['address']
          }
        },
        {
          name: 'analyze_ethereum_address',
          description: 'Analyze Ethereum address for suspicious activity and smart contract risks',
          inputSchema: {
            type: 'object',
            properties: {
              address: { type: 'string', description: 'Ethereum address to analyze' }
            },
            required: ['address']
          }
        },
        {
          name: 'analyze_hedera_account',
          description: 'Analyze Hedera account for suspicious behavior patterns',
          inputSchema: {
            type: 'object',
            properties: {
              account_id: { type: 'string', description: 'Hedera account ID (e.g., 0.0.123456)' }
            },
            required: ['account_id']
          }
        },
        {
          name: 'analyze_solana_wallet',
          description: 'Analyze Solana wallet for suspicious activity and token risks',
          inputSchema: {
            type: 'object',
            properties: {
              wallet_address: { type: 'string', description: 'Solana wallet address to analyze' }
            },
            required: ['wallet_address']
          }
        },
        {
          name: 'detect_rug_pull_ethereum',
          description: 'Detect potential rug pull patterns in Ethereum smart contracts',
          inputSchema: {
            type: 'object',
            properties: {
              contract_address: { type: 'string', description: 'Ethereum contract address to analyze' }
            },
            required: ['contract_address']
          }
        },
        {
          name: 'detect_pump_dump_solana',
          description: 'Detect pump and dump schemes in Solana tokens',
          inputSchema: {
            type: 'object',
            properties: {
              token_address: { type: 'string', description: 'Solana token address to analyze' }
            },
            required: ['token_address']
          }
        },
        {
          name: 'analyze_cross_chain_activity',
          description: 'Analyze suspicious activity across multiple blockchain networks',
          inputSchema: {
            type: 'object',
            properties: {
              addresses: {
                type: 'object',
                properties: {
                  bitcoin: { type: 'string', description: 'Bitcoin address' },
                  ethereum: { type: 'string', description: 'Ethereum address' },
                  hedera: { type: 'string', description: 'Hedera account ID' },
                  solana: { type: 'string', description: 'Solana wallet address' }
                }
              }
            },
            required: ['addresses']
          }
        },
        {
          name: 'generate_crime_report',
          description: 'Generate comprehensive crime analysis report for multiple addresses',
          inputSchema: {
            type: 'object',
            properties: {
              addresses: {
                type: 'array',
                items: { type: 'string' },
                description: 'List of blockchain addresses to analyze'
              },
              report_type: {
                type: 'string',
                enum: ['summary', 'detailed', 'forensic'],
                description: 'Type of report to generate'
              }
            },
            required: ['addresses']
          }
        },
        {
          name: 'check_address_reputation',
          description: 'Check address reputation against known crime databases',
          inputSchema: {
            type: 'object',
            properties: {
              address: { type: 'string', description: 'Blockchain address to check' },
              blockchain: {
                type: 'string',
                enum: ['bitcoin', 'ethereum', 'hedera', 'solana'],
                description: 'Blockchain network'
              }
            },
            required: ['address', 'blockchain']
          }
        }
      ];

      return {
        jsonrpc: '2.0',
        id: request.id,
        result: { tools }
      };
    }

    if (request.method === 'tools/call') {
      const { name, arguments: args } = request.params || {};

      if (!name) {
        return {
          jsonrpc: '2.0',
          id: request.id,
          error: { code: -32602, message: 'Invalid params - missing tool name' }
        };
      }

      try {
        let result;

        switch (name) {
          case 'analyze_bitcoin_address':
            if (!args?.address) {
              throw new Error('Missing required parameter: address');
            }
            result = await analyzeBitcoinAddress(args.address);
            break;

          case 'analyze_ethereum_address':
            if (!args?.address) {
              throw new Error('Missing required parameter: address');
            }
            result = await analyzeEthereumAddress(args.address, process.env);
            break;

          case 'analyze_hedera_account':
            if (!args?.account_id) {
              throw new Error('Missing required parameter: account_id');
            }
            result = await analyzeHederaAccount(args.account_id);
            break;

          case 'analyze_solana_wallet':
            if (!args?.wallet_address) {
              throw new Error('Missing required parameter: wallet_address');
            }
            result = await analyzeSolanaWallet(args.wallet_address, process.env);
            break;

          case 'detect_rug_pull_ethereum':
            if (!args?.contract_address) {
              throw new Error('Missing required parameter: contract_address');
            }
            result = await detectRugPullEthereum(args.contract_address);
            break;

          case 'detect_pump_dump_solana':
            if (!args?.token_address) {
              throw new Error('Missing required parameter: token_address');
            }
            result = await detectPumpDumpSolana(args.token_address, process.env);
            break;

          case 'analyze_cross_chain_activity':
            if (!args?.addresses) {
              throw new Error('Missing required parameter: addresses');
            }
            result = await analyzeCrossChainActivity(args.addresses);
            break;

          case 'generate_crime_report':
            if (!args?.addresses) {
              throw new Error('Missing required parameter: addresses');
            }
            result = await generateCrimeReport(args.addresses, args.report_type || 'summary');
            break;

          case 'check_address_reputation':
            if (!args?.address || !args?.blockchain) {
              throw new Error('Missing required parameters: address, blockchain');
            }
            result = await checkAddressReputation(args.address, args.blockchain);
            break;

          default:
            throw new Error(`Unknown tool: ${name}`);
        }

        return {
          jsonrpc: '2.0',
          id: request.id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2)
              }
            ]
          }
        };

      } catch (error) {
        return {
          jsonrpc: '2.0',
          id: request.id,
          error: {
            code: -32603,
            message: `Tool execution failed: ${error.message}`
          }
        };
      }
    }

    return {
      jsonrpc: '2.0',
      id: request.id,
      error: { code: -32601, message: `Method not found: ${request.method}` }
    };
  }
}

// Start the stdio server
handleStdio().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});